# Absolute Engineering Services

Overview website for Absolute Engineering Services.

## Enquiry form

The enquiry form posts to `/api/enquiry`. The server forwards a valid enquiry to Web3Forms. The Web3Forms access key is read from the `WEB3FORMS_ACCESS_KEY` environment variable and is not included in the page. The destination inbox is configured in the Web3Forms account, not in the page.

## Local preview

```bash
npm start
```

The site listens on port 3000 unless `PORT` is set.
