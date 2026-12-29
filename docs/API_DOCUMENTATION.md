# API
Interactive docs: `/docs`. Protected routes need `Authorization: Bearer <token>`.

| Route | Login | Purpose |
|---|---|---|
| GET /health | no | Server status |
| POST /api/auth/register, /login | no | Returns a token |
| POST /api/auth/logout; GET, PATCH, DELETE /api/auth/me | yes | Session and profile |
| GET /api/categories | no | Category names |
| GET, POST /api/garments; GET, DELETE /api/garments/{id}; GET /api/garments/{id}/image | yes | Own and sample garments |
| GET /api/trending | yes | Your recent favorites |
| GET, POST /api/favorites; DELETE /api/favorites/{id} | yes | Favorites |
| POST /api/tryon; GET /api/tryon/{id} | yes | Start and poll a try-on |
| GET /api/result/{id} | no (random id) | Result image |
