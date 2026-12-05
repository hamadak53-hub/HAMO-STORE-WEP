# HAMO STORE Reseller API (v1)

Base URL: `https://ufkdrdkwenimhyzqeduh.supabase.co/functions/v1/reseller-api`

Authentication: send the reseller API key as `Authorization: Bearer hmo_live_...`. Never expose this key in browser JavaScript or mobile apps; store it on your server.

All requests are JSON POST requests. Amounts are EGP.

## Actions

### List enabled services
```json
{ "action": "services", "limit": 100, "offset": 0 }
```
Returns only active SMMFedex services for which HAMO STORE has configured a reseller-specific rate. Pagination is supported: `limit` defaults to 100 (maximum 500), and `offset` defaults to 0.

### Get balance
```json
{ "action": "balance" }
```

### Create order
```json
{ "action": "add", "service": "SERVICE_UUID", "link": "https://example.com/profile", "quantity": 1000 }
```
Automated order submission is temporarily paused while the new provider adapter is completed. This action returns HTTP 503 and does not deduct reseller balance.

### Track order
```json
{ "action": "status", "order": 12345 }
```
Returns the saved HAMO STORE order status. It does not query the retired provider.

## Security and current scope
- API keys are stored as SHA-256 hashes and shown only once at creation.
- Revoking a key blocks future requests.
- Only admin-approved resellers can use the API.
- Reseller balance and existing order history are preserved.
- The legacy provider integration is disabled. No requests are sent to it.
- Automated submission will remain unavailable until the replacement provider adapter and reconciliation flow are implemented and verified.
- Never send an API key from a public browser or commit it to source control.
