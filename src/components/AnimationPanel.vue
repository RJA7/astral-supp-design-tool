<template>
  <div class="panel">
    <div class="panel-header">
      <span>Animation</span>
      <span class="hint">— select an object with animation tracks —</span>
    </div>
    <div class="panel-body">
      <div class="placeholder">
        Curve-based animation timeline (Pixi) — coming soon
      </div>
    </div>
  </div>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}
.panel-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-dim);
  background: var(--bg-panel-header);
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.hint {
  font-weight: 400;
  text-transform: none;
  letter-spacing: 0;
  font-style: italic;
  opacity: 0.6;
}
.panel-body {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.placeholder {
  font-size: 12px;
  color: var(--text-dim);
  font-style: italic;
  opacity: 0.5;
}
</style>
