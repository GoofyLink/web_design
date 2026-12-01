/**
 * @file 按需加载浏览器人像分割模型并生成蒙版；模型输出仍可由用户手工修正。
 */
import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';
import simdLoader from '../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url';
import simdBinary from '../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url';
import plainLoader from '../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_nosimd_internal.js?url';
import plainBinary from '../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_nosimd_internal.wasm?url';
import modelUrl from '../../assets/models/selfie_segmenter.tflite?url';

/**
 * 使用随应用提供的模型和 WASM 在浏览器计算人像蒙版，不上传图片推理。
 * SIMD 不可用时选择兼容运行时；蒙版用于后续抠图，不是新的原始照片。
 */
export async function portraitMask(
  source: HTMLCanvasElement,
): Promise<HTMLCanvasElement> {
  const simd = await FilesetResolver.isSimdSupported();
  const initialization = ImageSegmenter.createFromOptions(
    {
      wasmLoaderPath: simd ? simdLoader : plainLoader,
      wasmBinaryPath: simd ? simdBinary : plainBinary,
    },
    {
      baseOptions: { modelAssetPath: modelUrl, delegate: 'CPU' },
      runningMode: 'IMAGE',
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    },
  );
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      reject(Error('本地识别引擎加载超时，请刷新重试'));
    }, 45000);
  });
  // Close late initialization after a timeout instead of leaking a WASM instance.
  void initialization.then(
    (engine) => {
      if (timedOut) engine.close();
    },
    () => undefined,
  );
  const segmenter = await Promise.race([initialization, timeout]).finally(() =>
    clearTimeout(timer),
  );
  try {
    const result = segmenter.segment(source);
    try {
      // The binary selfie model has one output: foreground/person confidence.
      const mask = result.confidenceMasks?.[0];
      if (!mask) throw Error('未获得人像蒙版，请使用手动修边或更换图片');
      const values = mask.getAsFloat32Array();
      let foreground = 0;
      const pixels = new ImageData(mask.width, mask.height);
      for (let i = 0; i < values.length; i++) {
        const confidence = Math.max(0, Math.min(1, (values[i] - 0.15) / 0.7));
        const alpha = confidence * confidence * (3 - 2 * confidence);
        pixels.data[i * 4] =
          pixels.data[i * 4 + 1] =
          pixels.data[i * 4 + 2] =
            255;
        pixels.data[i * 4 + 3] = Math.round(alpha * 255);
        if (values[i] > 0.5) foreground++;
      }
      if (foreground < values.length * 0.001)
        throw Error('没有识别到清晰人像，请更换图片或使用手动擦除');
      const canvas = document.createElement('canvas');
      canvas.width = mask.width;
      canvas.height = mask.height;
      canvas.getContext('2d')!.putImageData(pixels, 0, 0);
      return canvas;
    } finally {
      result.close();
    }
  } finally {
    segmenter.close();
  }
}
