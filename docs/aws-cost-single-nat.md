# Cost: single NAT for prod

Prod defaults to **`nat_gateway_strategy = "single"`** to avoid paying for
3 NAT Gateways (~$90+/mo) while MyWorkspace traffic is still early.

## Apply (targeted)

Preferred:

```bash
cd terraform/environments/prod
AWS_PROFILE=terraform terraform plan -target=module.network
AWS_PROFILE=terraform terraform apply -target=module.network
```

If the Terraform AWS provider times out locally, the same end-state can be
applied via AWS CLI (already done for prod on 2026-09-11):

1. Keep NAT in the primary AZ
2. Point all `private-rt-*` default routes at that NAT
3. Delete the other NAT Gateways and release their EIPs
4. Sync Terraform state keys `us-east-1a` → `primary` and `state rm` the deleted ones

Current prod NAT: `workspace-engine-prod-nat-primary` (`nat-0bd0b525c04604e3f`).

## Rollback

Set `nat_gateway_strategy = "one_per_az"` in `terraform.tfvars` and apply
`module.network` again.

## Keep list

See the MyWorkspace keep / stop checklist in the PR notes or ask the agent
for the latest account inventory.
