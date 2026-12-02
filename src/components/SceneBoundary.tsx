import { Component, type ReactNode } from 'react';

/**
 * WebGL can be missing or blocked. The page still works without a 3D scene, so
 * a failure inside one must never take the rest of the site down with it.
 */
export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
