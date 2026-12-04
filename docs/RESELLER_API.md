# HAMO STORE Reseller API (v1)

Base URL: `https://ufkdrdkwenimhyzqeduh.supabase.co/functions/v1/reseller-api`

Authentication: send the reseller API key as `Authorization: Bearer hmo_live_...`. Never expose this key in browser JavaScript or mobile apps; store it on your server.

All requests are JSON POST requests. Amounts are EGP.

## Actions

### List enabled services
```json
{ "action": "services" }
```
Returns only active DrD3M Default-type services for which HAMO STORE has configured a reseller-specific rate.

### Get balance
```json
{ "action": "balance" }
```

### Create order
```json
{ "action": "add", "service": "SERVICE_UUID", "link": "https://example.com/profile", "quantity": 1000 }
```
Also send a unique `Idempotency-Key` header (8-128 safe characters). Service IDs are UUIDs returned by the services action. The reseller rate is charged per 1,000 units. Quantity limits are enforced from the provider catalog. The order is submitted to the currently supported DrD3M adapter. If provider response is uncertain, do not retry with a new idempotency key; query status and contact support.

### Track order
```json
{ "action": "status", "order": 12345 }
```
Use the numeric order number or the internal order UUID.

## Security and current scope
- API keys are stored as SHA-256 hashes and shown only once at creation.
- Revoking a key blocks future requests.
- Only admin-approved resellers can use the API.
- Each order is atomically checked against the reseller balance and has an idempotency record.
- Only enabled DrD3M services of type `Default` with a configured reseller price are currently available through `add`.
- Other providers and custom service types remain disabled until their adapters and reconciliation flows are tested.
- Never send an API key from a public browser or commit it to source control.
