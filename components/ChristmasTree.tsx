import React, { useMemo, useState } from 'react';
import Foliage from './Foliage';
import Ornaments from './Ornaments';
import Polaroid from './Polaroid';
import Star from './Star';
import { Vector3 } from 'three';
import GoldWire from './GoldWire';
import { PHOTO_RESOURCES } from '../constants';

interface ChristmasTreeProps {
  progress: number;
}

const ChristmasTree: React.FC<ChristmasTreeProps> = ({ progress }) => {
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  const anchors = useMemo(() => PHOTO_RESOURCES.map(() => new Vector3()), []);

  // 处理点击背景取消选中
  const handleMissed = () => {
    if (selectedPhotoId !== null) {
      setSelectedPhotoId(null);
    }
  };

  return (
    // onPointerMissed 会在点击未命中任何物体时触发
    <group onPointerMissed={handleMissed}>
      <Star progress={progress} />

      <Foliage progress={progress} />
      
      <Ornaments progress={progress} />
      
      {PHOTO_RESOURCES.map((url, i) => (
        <Polaroid 
          key={i} 
          id={`photo-${i}`}
          url={url}
          anchor={anchors[i]}
          index={i}
          total={PHOTO_RESOURCES.length}
          progress={progress}
          isZoomed={selectedPhotoId === `photo-${i}`}
          // onSelect 现在只负责“选中”这个动作，关闭由 onPointerMissed 处理
          onSelect={() => setSelectedPhotoId(`photo-${i}`)}
        />
      ))}
      <GoldWire anchors={anchors} progress={progress} dim={selectedPhotoId !== null} />
    </group>
  );
};

export default ChristmasTree;