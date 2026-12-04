# @a11ied/mcp-server

`@a11ied/mcp-server` is the [Model Context Protocol](https://modelcontextprotocol.io) server for the a11ied toolkit. It exposes a11ied's WCAG and ARIA pattern lookups, axe scans, screen reader sessions, and audit tracking as tools to AI agents and editors over stdio.

## internal package

This is an internal package of [`a11ied`](https://www.npmjs.com/package/a11ied). It is published because `a11ied` depends on it, and its API can change in any release. Install `a11ied` instead.

## start via CLI

```sh
a1 mcp
```

## start programmatically

```ts
import { createMcpServer } from '@a11ied/mcp-server';
```

## usage with agents

See the [MCP reference](https://hypothesi.github.io/a11ied/reference/mcp/) for tool names and their inputs, and [Set up an AI agent](https://hypothesi.github.io/a11ied/guides/agents/) for agent configurations.
