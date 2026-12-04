export interface WebGLCapabilities {
  available: boolean;
  isSoftwareGl: boolean;
}

/**
 * Проверяет доступность WebGL и определяет, используется ли программный рендеринг
 * (SwiftShader, llvmpipe, WARP) для безопасного подбора качества графики.
 */
export function detectWebGLCapabilities(): WebGLCapabilities {
  if (typeof document === 'undefined') {
    return { available: false, isSoftwareGl: false };
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ??
      (canvas.getContext('webgl') as WebGLRenderingContext | null);

    if (!gl) {
      return { available: false, isSoftwareGl: false };
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererParam = debugInfo ? debugInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererString = String(gl.getParameter(rendererParam) ?? '');
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      rendererString,
    );

    // Освобождаем временный контекст проверки, чтобы не расходовать лимит браузера
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    return { available: true, isSoftwareGl };
  } catch {
    return { available: false, isSoftwareGl: false };
  }
}
