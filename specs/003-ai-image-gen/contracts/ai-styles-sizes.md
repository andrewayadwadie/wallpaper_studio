# Contract: GET /api/v1/ai/styles & GET /api/v1/ai/sizes

**Auth**: Bearer token (ADMIN)

---

## GET /api/v1/ai/styles

Returns the list of available visual styles for image generation.

### Response 200

```json
{
  "success": true,
  "data": [
    { "id": "minimalist", "label": "Minimalist" },
    { "id": "abstract",   "label": "Abstract"   },
    { "id": "nature",     "label": "Nature"      },
    { "id": "dark",       "label": "Dark"        },
    { "id": "neon",       "label": "Neon"        },
    { "id": "vintage",    "label": "Vintage"     }
  ],
  "message": "Styles retrieved"
}
```

---

## GET /api/v1/ai/sizes

Returns the list of supported output sizes with display metadata.

### Response 200

```json
{
  "success": true,
  "data": [
    { "id": "1080x1920", "label": "Portrait",  "width": 1080, "height": 1920, "aspectRatio": "9:16"  },
    { "id": "1080x1080", "label": "Square",    "width": 1080, "height": 1080, "aspectRatio": "1:1"   },
    { "id": "1920x1080", "label": "Landscape", "width": 1920, "height": 1080, "aspectRatio": "16:9"  },
    { "id": "2160x3840", "label": "4K",        "width": 2160, "height": 3840, "aspectRatio": "9:16"  }
  ],
  "message": "Sizes retrieved"
}
```

---

## GET /api/v1/ai/providers

Returns the list of supported AI providers.

### Response 200

```json
{
  "success": true,
  "data": [
    { "id": "gemini",     "label": "Gemini Pro",      "available": true  },
    { "id": "nanoBanana", "label": "Nano Banana 2",   "available": false }
  ],
  "message": "Providers retrieved"
}
```

`available: false` indicates the provider is configured as a stub (Nano Banana 2 pending API details confirmation). The frontend SHOULD disable or visually indicate unavailable providers.
