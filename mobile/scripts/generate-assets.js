/**
 * Generate NSIA App Icons and Splash Screen
 */

const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const COLORS = {
  primary: '#1a5f2a',
  primaryDark: '#0d4a1c',
  white: '#ffffff',
  gold: '#f5a623',
};

/**
 * Draw NSIA logo on canvas
 */
function drawLogo(ctx, centerX, centerY, size, showText = true) {
  // Background circle
  ctx.beginPath();
  ctx.arc(centerX, centerY, size * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.white;
  ctx.fill();

  // Inner decorative circle
  ctx.beginPath();
  ctx.arc(centerX, centerY, size * 0.4, 0, Math.PI * 2);
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = size * 0.02;
  ctx.stroke();

  // Mosque dome shape
  ctx.beginPath();
  ctx.moveTo(centerX - size * 0.25, centerY + size * 0.1);
  ctx.quadraticCurveTo(centerX, centerY - size * 0.25, centerX + size * 0.25, centerY + size * 0.1);
  ctx.fillStyle = COLORS.primary;
  ctx.fill();

  // Minaret left
  ctx.fillStyle = COLORS.primary;
  ctx.fillRect(centerX - size * 0.28, centerY - size * 0.15, size * 0.04, size * 0.25);

  // Minaret right
  ctx.fillRect(centerX + size * 0.24, centerY - size * 0.15, size * 0.04, size * 0.25);

  // Crescent moon
  ctx.beginPath();
  ctx.arc(centerX, centerY - size * 0.18, size * 0.06, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.gold;
  ctx.fill();

  // Text "NSIA"
  if (showText) {
    ctx.font = `bold ${size * 0.12}px Arial`;
    ctx.fillStyle = COLORS.primary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NSIA', centerX, centerY + size * 0.28);
  }
}

/**
 * Generate app icon (1024x1024)
 */
function generateIcon() {
  const size = 1024;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = COLORS.primary;
  ctx.fillRect(0, 0, size, size);

  // Draw logo
  drawLogo(ctx, size / 2, size / 2, size, true);

  return canvas.toBuffer('image/png');
}

/**
 * Generate adaptive icon foreground (1024x1024)
 */
function generateAdaptiveIcon() {
  const size = 1024;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Transparent background (adaptive icon handles background)
  ctx.clearRect(0, 0, size, size);

  // Draw logo centered with some padding for safe area
  drawLogo(ctx, size / 2, size / 2, size * 0.7, true);

  return canvas.toBuffer('image/png');
}

/**
 * Generate favicon (48x48)
 */
function generateFavicon() {
  const size = 48;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = COLORS.primary;
  ctx.fillRect(0, 0, size, size);

  // Simple "N" letter for favicon
  ctx.font = `bold ${size * 0.6}px Arial`;
  ctx.fillStyle = COLORS.white;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', size / 2, size / 2);

  return canvas.toBuffer('image/png');
}

/**
 * Generate splash screen (2048x2048)
 */
function generateSplash() {
  const size = 2048;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Background gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, size);
  gradient.addColorStop(0, COLORS.primary);
  gradient.addColorStop(1, COLORS.primaryDark);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  // Draw logo
  drawLogo(ctx, size / 2, size / 2 - size * 0.05, size * 0.5, false);

  // App name
  ctx.font = `bold ${size * 0.08}px Arial`;
  ctx.fillStyle = COLORS.white;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NSIA', size / 2, size / 2 + size * 0.2);

  // Tagline
  ctx.font = `${size * 0.025}px Arial`;
  ctx.fillStyle = COLORS.white;
  ctx.globalAlpha = 0.8;
  ctx.fillText('North Shore Islamic Association', size / 2, size / 2 + size * 0.28);

  return canvas.toBuffer('image/png');
}

/**
 * Generate notification icon (96x96)
 */
function generateNotificationIcon() {
  const size = 96;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Transparent background
  ctx.clearRect(0, 0, size, size);

  // Simple mosque silhouette for notification
  ctx.fillStyle = COLORS.white;

  // Dome
  ctx.beginPath();
  ctx.moveTo(size * 0.2, size * 0.6);
  ctx.quadraticCurveTo(size / 2, size * 0.1, size * 0.8, size * 0.6);
  ctx.fill();

  // Base
  ctx.fillRect(size * 0.15, size * 0.6, size * 0.7, size * 0.3);

  // Crescent
  ctx.beginPath();
  ctx.arc(size / 2, size * 0.25, size * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.gold;
  ctx.fill();

  return canvas.toBuffer('image/png');
}

// Main execution
const assetsDir = path.join(__dirname, '..', 'assets');

console.log('Generating NSIA app assets...');

// Generate and save icons
fs.writeFileSync(path.join(assetsDir, 'icon.png'), generateIcon());
console.log('✓ Generated icon.png (1024x1024)');

fs.writeFileSync(path.join(assetsDir, 'adaptive-icon.png'), generateAdaptiveIcon());
console.log('✓ Generated adaptive-icon.png (1024x1024)');

fs.writeFileSync(path.join(assetsDir, 'favicon.png'), generateFavicon());
console.log('✓ Generated favicon.png (48x48)');

fs.writeFileSync(path.join(assetsDir, 'splash.png'), generateSplash());
console.log('✓ Generated splash.png (2048x2048)');

fs.writeFileSync(path.join(assetsDir, 'notification-icon.png'), generateNotificationIcon());
console.log('✓ Generated notification-icon.png (96x96)');

console.log('\nAll assets generated successfully!');
