FROM n8nio/n8n@sha256:9a233a6b05e1265c17b6969e4e8514529981cb2b9711c8b8e3d5be2b6b44eb03
USER root
ARG TARGETARCH
RUN case "$TARGETARCH" in arm64) arch=arm64;; amd64) arch=x64;; *) exit 1;; esac && \
    npm install --prefix /opt/cli --ignore-scripts --no-audit --no-fund "@openai/codex@0.177.4-linux-$arch" && \
    cp "$(find /opt/cli -type f -name codex | head -1)" /usr/local/bin/codex && \
    chmod 755 /usr/local/bin/codex && codex --version
COPY bridge.cjs /opt/bridge.cjs
USER node
ENV HOME=/tmp/home
WORKDIR /tmp
ENTRYPOINT ["node","/opt/bridge.cjs"]
