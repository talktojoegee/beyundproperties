# Fix proxy output — app DATABASE_URL is assembled in the secrets module
output "proxy_endpoint" { value = aws_db_proxy.this.endpoint }
output "proxy_arn" { value = aws_db_proxy.this.arn }
