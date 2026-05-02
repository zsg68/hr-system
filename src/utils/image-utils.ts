
/**
 * 将图片文件压缩至 1MB 以下
 * @param file 原始文件
 * @returns 压缩后的文件
 */
export async function compressImage(file: File): Promise<{ file: File; compressed: boolean; originalSize: number; newSize: number }> {
  const MAX_SIZE = 1 * 1024 * 1024; // 1MB
  const originalSize = file.size;

  if (originalSize <= MAX_SIZE) {
    return { file, compressed: false, originalSize, newSize: originalSize };
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // 限制分辨率到 1080p
        const MAX_RESOLUTION = 1920;
        if (width > MAX_RESOLUTION || height > MAX_RESOLUTION) {
          if (width > height) {
            height = (height / width) * MAX_RESOLUTION;
            width = MAX_RESOLUTION;
          } else {
            width = (width / height) * MAX_RESOLUTION;
            height = MAX_RESOLUTION;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        let quality = 0.8;
        const iterativeCompress = (q: number) => {
          canvas.toBlob(
            (blob) => {
              if (blob) {
                if (blob.size <= MAX_SIZE || q <= 0.1) {
                  const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".webp", {
                    type: 'image/webp',
                    lastModified: Date.now(),
                  });
                  resolve({
                    file: compressedFile,
                    compressed: true,
                    originalSize,
                    newSize: blob.size,
                  });
                } else {
                  iterativeCompress(q - 0.1);
                }
              } else {
                reject(new Error('Canvas toBlob failed'));
              }
            },
            'image/webp',
            q
          );
        };

        iterativeCompress(quality);
      };
      img.onerror = () => reject(new Error('Image load failed'));
    };
    reader.onerror = () => reject(new Error('File read failed'));
  });
}

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * 获取裁剪后的图片
 */
export async function getCroppedImg(
  imageSrc: string,
  pixelCrop: { x: number; y: number; width: number; height: number },
  flip = { horizontal: false, vertical: false }
): Promise<Blob | null> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return null;
  }

  // 设置画布尺寸为裁剪后的尺寸
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  // 绘制裁剪后的图片
  ctx.translate(pixelCrop.width / 2, pixelCrop.height / 2);
  ctx.scale(flip.horizontal ? -1 : 1, flip.vertical ? -1 : 1);
  ctx.translate(-pixelCrop.width / 2, -pixelCrop.height / 2);

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return new Promise((resolve) => {
    canvas.toBlob((file) => {
      resolve(file);
    }, 'image/jpeg');
  });
}

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous');
    image.src = url;
  });
}

