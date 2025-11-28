# Contributing to Outline Meilisearch Plugin

Thank you for your interest in contributing! This document provides guidelines for contributing to the project.

## Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/outline-meilisearch-plugin.git
   cd outline-meilisearch-plugin
   ```

2. **Symlink to Outline**
   ```bash
   ln -s $(pwd) /path/to/outline/plugins/meilisearch
   ```

3. **Install dependencies in Outline**
   ```bash
   cd /path/to/outline
   yarn add meilisearch
   ```

4. **Start Meilisearch**
   ```bash
   docker run -d -p 7700:7700 \
     -e MEILI_MASTER_KEY=testkey \
     getmeili/meilisearch:v1.7
   ```

5. **Configure Outline**
   ```bash
   echo "MEILISEARCH_ENABLED=true" >> .env
   echo "MEILISEARCH_HOST=http://localhost:7700" >> .env
   echo "MEILISEARCH_API_KEY=testkey" >> .env
   ```

## Code Structure

```
plugin/
├── server/
│   ├── api/           # API routes and schemas
│   ├── storage/       # Meilisearch client adapter
│   ├── helpers/       # Search and indexing logic
│   ├── processors/    # Event processors
│   └── tasks/         # Background tasks
├── scripts/           # Utility scripts
└── tests/             # Test files
```

## Making Changes

### 1. Create a Branch

```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/your-bug-fix
```

### 2. Make Your Changes

- Follow Outline's coding style
- Use TypeScript strict mode
- Add JSDoc comments for public APIs
- Keep functions small and focused

### 3. Test Your Changes

```bash
# Run tests
cd /path/to/outline
yarn test plugins/meilisearch

# Test manually
yarn dev:watch
# Test the API endpoint
```

### 4. Commit Your Changes

```bash
git add .
git commit -m "feat: add feature description"
# or
git commit -m "fix: fix bug description"
```

**Commit Message Format:**
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `test:` Adding or updating tests
- `refactor:` Code refactoring
- `perf:` Performance improvements
- `chore:` Maintenance tasks

### 5. Push and Create PR

```bash
git push origin feature/your-feature-name
```

Then create a pull request on GitHub.

## Testing Guidelines

### Unit Tests

Add tests for new functionality:

```typescript
describe("MeilisearchHelper", () => {
  it("should index document correctly", async () => {
    const document = await buildDocument();
    await MeilisearchHelper.indexDocument(document);
    // Assertions
  });
});
```

### Integration Tests

Test API endpoints:

```typescript
describe("#documents.answerQuestion", () => {
  it("should return relevant results", async () => {
    const user = await buildUser();
    const res = await server.post("/api/documents.answerQuestion", {
      body: { token: user.getJwtToken(), question: "test query" }
    });
    expect(res.status).toBe(200);
  });
});
```

### Manual Testing

1. Create test documents in Outline
2. Test search with various queries
3. Test filtering options
4. Verify fallback to PostgreSQL works
5. Test bulk sync script

## Code Style

### TypeScript

```typescript
// ✅ Good
export default class MeilisearchHelper {
  /**
   * Index a document in Meilisearch.
   *
   * @param document - The document to index
   */
  public static async indexDocument(document: Document): Promise<void> {
    // Implementation
  }
}

// ❌ Bad
class MeilisearchHelper {
  static indexDocument(document: any) {
    // No JSDoc, no types, not async
  }
}
```

### Error Handling

```typescript
// ✅ Good
try {
  await MeilisearchHelper.indexDocument(document);
} catch (error) {
  Logger.error("Failed to index document", error);
  // Don't throw - graceful degradation
}

// ❌ Bad
await MeilisearchHelper.indexDocument(document);
// Uncaught errors will crash the app
```

### Logging

```typescript
// ✅ Good
Logger.info("Document indexed", { documentId: document.id });
Logger.error("Index failed", error, { documentId: document.id });

// ❌ Bad
console.log("Document indexed");  // Use Logger
Logger.info(JSON.stringify(data)); // Logger handles objects
```

## Pull Request Guidelines

### Before Submitting

- [ ] Tests pass (`yarn test plugins/meilisearch`)
- [ ] Code follows style guidelines
- [ ] JSDoc comments added for public APIs
- [ ] README updated if needed
- [ ] No console.log statements (use Logger)
- [ ] Changes tested manually

### PR Description Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
How did you test your changes?

## Related Issues
Closes #123
```

## Feature Requests

Open an issue with:
- Clear description of the feature
- Use case / motivation
- Example API or usage
- Any related research

## Bug Reports

Open an issue with:
- Steps to reproduce
- Expected behavior
- Actual behavior
- Environment details (Outline version, Meilisearch version)
- Error messages / logs

## Documentation

Update documentation when:
- Adding new features
- Changing API
- Fixing bugs that affect usage
- Adding configuration options

## Performance

Consider performance when:
- Indexing large numbers of documents
- Processing search queries
- Handling sync operations

Test with realistic data volumes:
- 1,000 documents (small)
- 10,000 documents (medium)
- 100,000+ documents (large)

## Security

- Never commit API keys or secrets
- Use environment variables
- Follow Outline's security patterns
- Sanitize user input
- Handle errors gracefully

## Review Process

1. Automated tests run on PR
2. Maintainer reviews code
3. Address feedback
4. Approved and merged

## Code of Conduct

Be respectful and constructive:
- Welcome newcomers
- Provide helpful feedback
- Focus on the code, not the person
- Assume good intentions

## Getting Help

- **Questions:** Open a discussion on GitHub
- **Bugs:** Open an issue
- **Chat:** Join Outline community (if available)

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing! 🙏
