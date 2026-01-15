/**
 * Responsive Design Utilities
 * Handles different screen sizes for iPhone, iPad, Android phones/tablets
 */

import { Dimensions, Platform, PixelRatio, ScaledSize } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { useMemo } from 'react';

// Base dimensions (iPhone 14 Pro as reference)
const BASE_WIDTH = 393;
const BASE_HEIGHT = 852;

// Get initial dimensions
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Breakpoints for different device types
export const BREAKPOINTS = {
  // Phones
  smallPhone: 320,    // iPhone SE, small Android phones
  phone: 375,         // iPhone 12 mini, standard phones
  largePhone: 414,    // iPhone Plus/Max, large Android phones

  // Tablets
  smallTablet: 600,   // Small tablets, large phones in landscape
  tablet: 768,        // iPad Mini, standard tablets
  largeTablet: 1024,  // iPad Pro, large tablets

  // Desktop (web)
  desktop: 1280,
};

// Device type based on screen width
export type DeviceType = 'phone' | 'tablet' | 'desktop';

/**
 * Get device type based on screen width
 */
export const getDeviceType = (width: number): DeviceType => {
  if (width >= BREAKPOINTS.tablet) {
    return width >= BREAKPOINTS.desktop ? 'desktop' : 'tablet';
  }
  return 'phone';
};

/**
 * Check if device is a tablet
 */
export const isTablet = (width: number): boolean => {
  return width >= BREAKPOINTS.smallTablet;
};

/**
 * Scale a value based on screen width
 * Useful for responsive font sizes and spacing
 */
export const scaleWidth = (size: number): number => {
  const scale = SCREEN_WIDTH / BASE_WIDTH;
  const newSize = size * scale;
  return Math.round(PixelRatio.roundToNearestPixel(newSize));
};

/**
 * Scale a value based on screen height
 * Useful for vertical spacing
 */
export const scaleHeight = (size: number): number => {
  const scale = SCREEN_HEIGHT / BASE_HEIGHT;
  const newSize = size * scale;
  return Math.round(PixelRatio.roundToNearestPixel(newSize));
};

/**
 * Moderate scale - less aggressive scaling
 * Good for font sizes where you want some responsiveness but not too much
 */
export const moderateScale = (size: number, factor: number = 0.5): number => {
  return size + (scaleWidth(size) - size) * factor;
};

/**
 * Scale font size with reasonable limits
 */
export const scaleFontSize = (size: number): number => {
  const scaled = moderateScale(size, 0.3);
  // Clamp font sizes to prevent too small or too large text
  const minSize = size * 0.8;
  const maxSize = size * 1.5;
  return Math.min(Math.max(scaled, minSize), maxSize);
};

/**
 * Get responsive value based on device type
 */
export const responsive = <T>(
  phone: T,
  tablet: T,
  desktop?: T
): T => {
  const deviceType = getDeviceType(SCREEN_WIDTH);
  if (deviceType === 'desktop') return desktop ?? tablet;
  if (deviceType === 'tablet') return tablet;
  return phone;
};

/**
 * Hook to get responsive values that update on orientation change
 */
export const useResponsive = () => {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const deviceType = getDeviceType(width);
    const isLandscape = width > height;
    const isTabletDevice = isTablet(width);

    return {
      width,
      height,
      deviceType,
      isLandscape,
      isTablet: isTabletDevice,
      isPhone: !isTabletDevice,

      // Responsive padding
      horizontalPadding: isTabletDevice ? 32 : 16,
      verticalPadding: isTabletDevice ? 24 : 16,

      // Responsive grid columns
      gridColumns: isTabletDevice ? (isLandscape ? 4 : 3) : (isLandscape ? 2 : 1),

      // Responsive font sizes
      fontSizes: {
        xs: scaleFontSize(10),
        sm: scaleFontSize(12),
        base: scaleFontSize(14),
        md: scaleFontSize(16),
        lg: scaleFontSize(18),
        xl: scaleFontSize(20),
        '2xl': scaleFontSize(24),
        '3xl': scaleFontSize(30),
        '4xl': scaleFontSize(36),
      },

      // Card dimensions
      cardWidth: isTabletDevice
        ? isLandscape
          ? (width - 64 - 24) / 3  // 3 columns with gaps
          : (width - 64 - 16) / 2   // 2 columns with gaps
        : width - 32,               // Full width minus padding

      // Event card image size
      eventImageSize: isTabletDevice ? 120 : 100,

      // Helper function for responsive values
      select: <T>(phone: T, tablet: T, desktop?: T): T => {
        if (deviceType === 'desktop') return desktop ?? tablet;
        if (deviceType === 'tablet') return tablet;
        return phone;
      },
    };
  }, [width, height]);
};

/**
 * Hook for responsive styles
 */
export const useResponsiveStyles = <T extends Record<string, any>>(
  stylesFn: (responsive: ReturnType<typeof useResponsive>) => T
): T => {
  const responsiveData = useResponsive();
  return useMemo(() => stylesFn(responsiveData), [responsiveData, stylesFn]);
};

/**
 * Get number of columns for grid based on screen width
 */
export const getGridColumns = (width: number, minItemWidth: number = 160): number => {
  const availableWidth = width - 32; // Account for padding
  return Math.max(1, Math.floor(availableWidth / minItemWidth));
};

/**
 * Calculate item width for grid layout
 */
export const getGridItemWidth = (
  screenWidth: number,
  columns: number,
  gap: number = 12,
  padding: number = 16
): number => {
  const totalGaps = (columns - 1) * gap;
  const totalPadding = padding * 2;
  return (screenWidth - totalPadding - totalGaps) / columns;
};

// Export screen dimensions for convenience
export { SCREEN_WIDTH, SCREEN_HEIGHT };
