# Runs the a11ied MCP server over stdio. MCP directories such as Glama build this image to
# start the server and list its tools. The container has no browser or screen reader, so
# use it for WCAG lookups; scans and screen reader sessions need a local install.
FROM node:24-slim

ARG A11IED_VERSION=0.3.0

RUN npm install --global --ignore-scripts a11ied@${A11IED_VERSION}

ENTRYPOINT ["a1", "mcp"]
