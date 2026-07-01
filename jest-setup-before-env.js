// This file runs before the test environment is set up
// We need to skip the peer dependency check before any imports happen

// Set environment variable to skip RNTL dependency checks
// This is needed in monorepos where dependencies are hoisted
process.env.RNTL_SKIP_DEPS_CHECK = 'true';
