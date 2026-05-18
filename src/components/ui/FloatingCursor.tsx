import React, { useEffect, useState } from 'react';

export const FloatingCursor = () => {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY });
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'BUTTON' ||
        target.tagName === 'A' ||
        target.closest('button') ||
        target.closest('a')
      ) {
        setIsHovering(true);
      } else {
        setIsHovering(false);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseover', handleMouseOver);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseover', handleMouseOver);
    };
  }, []);

  return (
    <div
      className="floating-cursor hidden lg:block"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: isHovering ? '50px' : '30px',
        height: isHovering ? '50px' : '30px',
        backgroundColor: isHovering ? 'rgba(255, 215, 0, 0.1)' : 'transparent',
      }}
    />
  );
};
