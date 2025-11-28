# Quick Setup Guide

This guide will help you get the Meilisearch plugin up and running quickly.

## Prerequisites

- Outline already installed and running
- Docker (for Meilisearch) or standalone Meilisearch installation
- Node.js and Yarn

## Step 1: Start Meilisearch

### Option A: Docker (Recommended)

Add to your `docker-compose.yml` or run:

```bash
docker run -d \
  --name meilisearch \
  -p 7700:7700 \
  -e MEILI_MASTER_KEY=your-secure-master-key-change-this \
  -v meili_data:/meili_data \
  --restart unless-stopped \
  getmeili/meilisearch:v1.7
```

### Option B: Standalone

Follow the [Meilisearch installation guide](https://docs.meilisearch.com/learn/getting_started/installation.html).

**Verify it's running:**

```bash
curl http://localhost:7700/health
# Should return: {"status":"available"}
```

## Step 2: Configure Outline

The plugin is already symlinked at `/Users/pete/Code/outline/plugins/meilisearch`.

**Update your `.env` file:**

```bash
# Enable Meilisearch
MEILISEARCH_ENABLED=true

# Meilisearch connection
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_API_KEY=your-secure-master-key-change-this

# Optional: Customize these if needed
MEILISEARCH_INDEX_PREFIX=outline_
MEILISEARCH_SYNC_STRATEGY=realtime
MEILISEARCH_SYNC_INTERVAL=15
```

## Step 3: Install Dependencies (Already Done!)

The `meilisearch` package has already been added to Outline's `package.json`.

## Step 4: Build and Restart Outline

```bash
cd /Users/pete/Code/outline

# Build
yarn build

# Restart (choose one)
yarn dev:watch        # Development mode
yarn start            # Production mode
```

## Step 5: Sync Existing Documents

After Outline starts, index your existing documents:

```bash
yarn ts-node plugins/meilisearch/scripts/bulkSync.ts
```

This will:
- Connect to Meilisearch
- Configure the index
- Index all existing documents in batches
- Show progress as it runs

## Step 6: Test the API

```bash
# Get your API token from Outline settings
export OUTLINE_API_KEY="your-api-key"

# Test the new endpoint
curl -X POST http://localhost:3000/api/documents.answerQuestion \
  -H "Authorization: Bearer $OUTLINE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "question": "How do I configure authentication?",
    "limit": 5
  }'
```

## Verification Checklist

- [ ] Meilisearch is running (`curl http://localhost:7700/health`)
- [ ] Environment variables are set in `.env`
- [ ] Outline built and restarted successfully
- [ ] Bulk sync completed without errors
- [ ] API endpoint responds to test query
- [ ] New documents automatically appear in search

## Troubleshooting

### Meilisearch not connecting

```bash
# Check if Meilisearch is running
docker ps | grep meilisearch

# Check Outline logs
tail -f logs/outline.log | grep -i meilisearch

# Test connection manually
curl http://localhost:7700/health
```

### Documents not syncing

```bash
# Check if realtime sync is enabled
echo $MEILISEARCH_SYNC_STRATEGY  # Should be "realtime"

# Check Outline logs for sync errors
grep -i "meilisearch" logs/outline.log

# Run manual sync again
yarn ts-node plugins/meilisearch/scripts/bulkSync.ts
```

### API endpoint not found

```bash
# Verify plugin is properly symlinked
ls -la plugins/meilisearch

# Check if Outline restarted after adding plugin
ps aux | grep node

# Verify meilisearch dependency was installed
yarn list meilisearch
```

## Next Steps

- Configure collection-specific searches
- Set up monitoring for Meilisearch
- Tune search relevance settings
- Consider batch sync for large deployments
- Explore advanced filtering options

## Development

### Running Tests

```bash
cd /Users/pete/Code/outline
yarn test plugins/meilisearch
```

### Plugin Development

The plugin is located at:
```
/Users/pete/Code/outline-meilisearch-plugin
```

Symlinked to:
```
/Users/pete/Code/outline/plugins/meilisearch
```

After making changes:
1. No need to reinstall - changes are reflected immediately via symlink
2. Restart Outline to pick up server-side changes
3. Frontend changes need `yarn build`

### Debugging

Enable debug logging:

```bash
DEBUG=meilisearch,outline:* yarn dev:watch
```

## Production Deployment

1. **Secure Meilisearch:**
   - Use strong API keys
   - Restrict network access
   - Enable HTTPS

2. **Resource Planning:**
   - Allocate 1-2GB RAM for Meilisearch
   - Monitor index size growth
   - Plan for ~20% of database size in storage

3. **High Availability:**
   - Consider dedicated Meilisearch server
   - Set up monitoring and alerts
   - Configure backup strategy

4. **Performance Tuning:**
   - Use batch sync for very large datasets
   - Tune Meilisearch settings for your workload
   - Monitor query performance

## Support

- **Plugin Issues:** [GitHub Issues](https://github.com/yourusername/outline-meilisearch-plugin/issues)
- **Meilisearch Docs:** https://docs.meilisearch.com
- **Outline Docs:** https://docs.getoutline.com

---

**Setup complete!** 🎉

Your Outline instance now has natural language search powered by Meilisearch.
