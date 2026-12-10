"""Uvicorn runner for local development and cloud (Render) startup."""

import os
import sys

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import uvicorn

if __name__ == "__main__":
    port_env = os.getenv("PORT")
    is_cloud = port_env is not None
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0" if is_cloud else "127.0.0.1",
        port=int(port_env) if port_env else 8000,
        reload=not is_cloud,
    )
