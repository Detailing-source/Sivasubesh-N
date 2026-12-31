# Absolute Engineering Services

Static website for Absolute Engineering Services. GitHub Pages can serve it from the root of the `main` branch.

## Enquiry form

The enquiry form posts to `https://api.web3forms.com/submit`. The Web3Forms access key is a public client-side key in a hidden form field. The destination inbox is configured in the Web3Forms account, not in the page.

## Local preview

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```
