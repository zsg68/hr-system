import React, { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, X, ImageIcon, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { compressImage, formatFileSize, getCroppedImg } from '@/utils/image-utils';
import { uploadPersonPhoto } from '@/db/api';
import Cropper, { Area } from 'react-easy-crop';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface ImageUploadProps {
  value?: string;
  onChange: (url: string) => void;
  disabled?: boolean;
}

export function ImageUpload({ value, onChange, disabled }: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 裁剪相关状态
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const onCropComplete = useCallback((_: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 格式校验
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('不支持的文件格式，请上传 JPG, PNG, GIF, WEBP 或 AVIF');
      return;
    }

    const reader = new FileReader();
    reader.addEventListener('load', () => {
      setImageSrc(reader.result as string);
      setCropModalOpen(true);
    });
    reader.readAsDataURL(file);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCropSave = async () => {
    if (!imageSrc || !croppedAreaPixels) return;

    setCropModalOpen(false);
    setIsUploading(true);
    setProgress(10);

    try {
      // 1. 获取裁剪后的图片
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      if (!croppedBlob) throw new Error('裁剪失败');
      
      const croppedFile = new File([croppedBlob], 'cropped-image.jpg', { type: 'image/jpeg' });
      setProgress(40);

      // 2. 压缩处理
      const result = await compressImage(croppedFile);
      setProgress(60);
      
      if (result.compressed) {
        toast.info(`图片已自动压缩: ${formatFileSize(result.originalSize)} -> ${formatFileSize(result.newSize)}`);
      }

      // 3. 上传
      const fileName = `${Date.now()}-photo.jpg`;
      const url = await uploadPersonPhoto(result.file, fileName);
      
      setProgress(100);
      onChange(url);
      toast.success('照片上传成功');
    } catch (error) {
      console.error('Upload failed:', error);
      toast.error('照片上传失败，请重试');
    } finally {
      setIsUploading(false);
      setProgress(0);
      setImageSrc(null);
    }
  };

  const handleRemove = () => {
    onChange('');
  };

  return (
    <div className="space-y-4 w-full">
      <div className="flex items-center gap-4">
        {value ? (
          <div className="relative w-32 h-40 border rounded-md overflow-hidden bg-muted group">
            <img src={value} alt="Person photo" className="w-full h-full object-cover" />
            <button
              onClick={handleRemove}
              className="absolute top-1 right-1 p-1 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              type="button"
              disabled={disabled}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div 
            onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
            className="w-32 h-40 border-2 border-dashed rounded-md flex flex-col items-center justify-center bg-muted text-muted-foreground cursor-pointer hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <ImageIcon className="h-8 w-8 mb-2" />
            <span className="text-xs">点击上传照片</span>
          </div>
        )}
        <div className="flex-1 space-y-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || isUploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {isUploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                正在处理...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                选择照片
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground">
            支持 JPG, PNG, WEBP. 上传后可手动裁剪 (3:4 比例最佳).
          </p>
          {isUploading && (
            <div className="w-full max-w-[200px] space-y-1">
              <Progress value={progress} className="h-1" />
              <p className="text-[10px] text-muted-foreground text-right">{progress}%</p>
            </div>
          )}
        </div>
      </div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/*"
        disabled={disabled || isUploading}
      />

      {/* 裁剪对话框 */}
      <Dialog open={cropModalOpen} onOpenChange={setCropModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>裁剪照片</DialogTitle>
          </DialogHeader>
          <div className="relative w-full h-[400px] bg-muted mt-4">
            {imageSrc && (
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={3 / 4}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            )}
          </div>
          <div className="mt-4 space-y-2">
            <p className="text-sm text-muted-foreground">缩放调整</p>
            <input
              type="range"
              value={zoom}
              min={1}
              max={3}
              step={0.1}
              aria-labelledby="Zoom"
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
            />
          </div>
          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={() => setCropModalOpen(false)}>取消</Button>
            <Button onClick={handleCropSave}>确认裁剪并上传</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
