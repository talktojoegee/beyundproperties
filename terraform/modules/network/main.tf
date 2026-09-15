variable "project_name" { type = string }
variable "environment" { type = string }
variable "vpc_cidr" { type = string }
variable "az_count" {
  type    = number
  default = 3
}
variable "nat_gateway_strategy" {
  type    = string
  default = "one_per_az"
}

data "aws_availability_zones" "available" {
  state = "available"
}

locals {
  azs = slice(data.aws_availability_zones.available.names, 0, var.az_count)

  # Carve /20 public, /20 private app, /20 private data from the VPC CIDR
  public_subnets  = [for i, az in local.azs : cidrsubnet(var.vpc_cidr, 4, i)]
  private_subnets = [for i, az in local.azs : cidrsubnet(var.vpc_cidr, 4, i + length(local.azs))]
  data_subnets    = [for i, az in local.azs : cidrsubnet(var.vpc_cidr, 4, i + 2 * length(local.azs))]

  name = "${var.project_name}-${var.environment}"

  # Stable primary AZ for single-NAT mode (avoid values(...) map iteration order).
  primary_public_az     = local.azs[0]
  single_nat_eip_map    = { primary = aws_subnet.public[local.primary_public_az] }
  nat_gateway_eip_map   = var.nat_gateway_strategy == "one_per_az" ? aws_subnet.public : local.single_nat_eip_map
}

resource "aws_vpc" "this" {
  cidr_block           = var.vpc_cidr
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name = "${local.name}-vpc"
  }
}

resource "aws_internet_gateway" "this" {
  vpc_id = aws_vpc.this.id
  tags   = { Name = "${local.name}-igw" }
}

resource "aws_subnet" "public" {
  for_each = { for idx, az in local.azs : az => { az = az, cidr = local.public_subnets[idx], idx = idx } }

  vpc_id                  = aws_vpc.this.id
  availability_zone       = each.value.az
  cidr_block              = each.value.cidr
  map_public_ip_on_launch = true

  tags = {
    Name = "${local.name}-public-${each.value.idx + 1}"
    Tier = "public"
  }
}

resource "aws_subnet" "private" {
  for_each = { for idx, az in local.azs : az => { az = az, cidr = local.private_subnets[idx], idx = idx } }

  vpc_id            = aws_vpc.this.id
  availability_zone = each.value.az
  cidr_block        = each.value.cidr

  tags = {
    Name = "${local.name}-private-app-${each.value.idx + 1}"
    Tier = "private-app"
  }
}

resource "aws_subnet" "data" {
  for_each = { for idx, az in local.azs : az => { az = az, cidr = local.data_subnets[idx], idx = idx } }

  vpc_id            = aws_vpc.this.id
  availability_zone = each.value.az
  cidr_block        = each.value.cidr

  tags = {
    Name = "${local.name}-private-data-${each.value.idx + 1}"
    Tier = "private-data"
  }
}

resource "aws_eip" "nat" {
  for_each = local.nat_gateway_eip_map

  domain = "vpc"
  tags   = { Name = "${local.name}-nat-eip-${each.key}" }
}

resource "aws_nat_gateway" "this" {
  for_each = aws_eip.nat

  allocation_id = each.value.id
  subnet_id = (
    var.nat_gateway_strategy == "one_per_az"
    ? aws_subnet.public[each.key].id
    : aws_subnet.public[local.primary_public_az].id
  )

  tags = { Name = "${local.name}-nat-${each.key}" }

  depends_on = [aws_internet_gateway.this]

  # Prefer creating the replacement NAT before tearing down old ones when
  # switching one_per_az → single (reduces private-subnet egress downtime).
  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.this.id
  tags   = { Name = "${local.name}-public-rt" }
}

resource "aws_route" "public_internet" {
  route_table_id         = aws_route_table.public.id
  destination_cidr_block = "0.0.0.0/0"
  gateway_id             = aws_internet_gateway.this.id
}

resource "aws_route_table_association" "public" {
  for_each       = aws_subnet.public
  subnet_id      = each.value.id
  route_table_id = aws_route_table.public.id
}

resource "aws_route_table" "private" {
  for_each = aws_subnet.private

  vpc_id = aws_vpc.this.id
  tags   = { Name = "${local.name}-private-rt-${each.key}" }
}

resource "aws_route" "private_nat" {
  for_each = aws_route_table.private

  route_table_id         = each.value.id
  destination_cidr_block = "0.0.0.0/0"
  nat_gateway_id = (
    var.nat_gateway_strategy == "one_per_az"
    ? aws_nat_gateway.this[each.key].id
    : aws_nat_gateway.this["primary"].id
  )
}

resource "aws_route_table_association" "private" {
  for_each       = aws_subnet.private
  subnet_id      = each.value.id
  route_table_id = aws_route_table.private[each.key].id
}

resource "aws_route_table" "data" {
  for_each = aws_subnet.data

  vpc_id = aws_vpc.this.id
  tags   = { Name = "${local.name}-data-rt-${each.key}" }
}

# Data tier has no default internet route (egress only via app tier if needed)
resource "aws_route_table_association" "data" {
  for_each       = aws_subnet.data
  subnet_id      = each.value.id
  route_table_id = aws_route_table.data[each.key].id
}

output "vpc_id" { value = aws_vpc.this.id }
output "vpc_cidr" { value = aws_vpc.this.cidr_block }
output "public_subnet_ids" { value = [for s in aws_subnet.public : s.id] }
output "private_subnet_ids" { value = [for s in aws_subnet.private : s.id] }
output "data_subnet_ids" { value = [for s in aws_subnet.data : s.id] }
output "availability_zones" { value = local.azs }
