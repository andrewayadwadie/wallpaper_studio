# API Contract: Health Check

**Module**: `health`
**Base path**: `/api/v1`
**Version**: v1
**Auth required**: None (public)

---

## GET /api/v1/health

Returns current server health status. Used for load balancer health checks, monitoring, and development readiness verification.

### Request

```
GET /api/v1/health
```

No headers or body required.

### Response — 200 OK (healthy)

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "timestamp": "2026-03-05T12:00:00.000Z",
    "uptime": 3600,
    "services": {
      "database": "ok",
      "redis": "ok"
    }
  },
  "message": "Service is healthy"
}
```

| Field | Type | Description |
|---|---|---|
| `status` | `"ok"` \| `"degraded"` | Overall health |
| `timestamp` | ISO 8601 string | Server time at response |
| `uptime` | number (seconds) | Process uptime |
| `services.database` | `"ok"` \| `"error"` | PostgreSQL ping result |
| `services.redis` | `"ok"` \| `"error"` | Redis ping result |

### Response — 503 Service Unavailable (degraded)

Returned when database or Redis is unreachable.

```json
{
  "success": false,
  "data": {
    "status": "degraded",
    "timestamp": "2026-03-05T12:00:00.000Z",
    "uptime": 3600,
    "services": {
      "database": "error",
      "redis": "ok"
    }
  },
  "message": "Service is degraded"
}
```

**Notes**:
- This endpoint is exempt from rate limiting.
- Response time MUST be under 500ms (SC-008).
- Database check: `SELECT 1` via Prisma `$queryRaw`.
- Redis check: `PING` via ioredis client.
