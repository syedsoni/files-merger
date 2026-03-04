# File Merger Website Specification

## 1. Project Overview
- **Project Name**: ColorFi Merge
- **Type**: Single-page web application
- **Core Functionality**: A vibrant, user-friendly file merger that allows users to upload multiple files of any type and merge them into a single downloadable package
- **Target Users**: Anyone needing to combine files quickly with a visually appealing interface

## 2. UI/UX Specification

### Layout Structure
- **Header**: Fixed top navigation with logo and title
- **Hero Section**: Main content area with drag-and-drop zone
- **File List Area**: Display uploaded files with remove option
- **Control Panel**: Merge options and action buttons
- **Footer**: Simple footer with credits

### Responsive Breakpoints
- Mobile: < 640px
- Tablet: 640px - 1024px
- Desktop: > 1024px

### Visual Design

#### Color Palette (Vibrant & Colorful)
- **Primary Gradient**: `#FF6B6B` (Coral) → `#4ECDC4` (Teal)
- **Secondary Gradient**: `#A8E6CF` (Mint) → `#FFD93D` (Yellow)
- **Accent 1**: `#FF8C42` (Orange)
- **Accent 2**: `#6C5CE7` (Purple)
- **Accent 3**: `#00CEC9` (Cyan)
- **Background**: `#0D0D1A` (Dark Navy)
- **Card Background**: `#1A1A2E` (Deep Purple-Black)
- **Text Primary**: `#FFFFFF`
- **Text Secondary**: `#B8B8D1`

#### Typography
- **Font Family**: 'Outfit' (Google Fonts) - modern, geometric sans-serif
- **Logo/Title**: 700 weight, 2.5rem
- **Headings**: 600 weight, 1.5rem
- **Body**: 400 weight, 1rem
- **Small Text**: 300 weight, 0.875rem

#### Spacing System
- Base unit: 8px
- Small: 8px
- Medium: 16px
- Large: 24px
- XLarge: 32px
- XXLarge: 48px

#### Visual Effects
- Glassmorphism cards with backdrop-filter blur
- Animated gradient backgrounds
- Floating particles/bubbles animation
- Smooth hover transitions (0.3s ease)
- Pulsing glow effects on buttons
- File drop zone pulse animation
- Staggered fade-in animations for elements

### Components

#### 1. Header
- Logo with gradient text effect
- Animated floating shapes background
- Semi-transparent glass effect

#### 2. Drop Zone
- Large dashed border area
- Gradient border animation
- Icon: Upload cloud icon
- Text: "Drop files here or click to browse"
- Hover: Scale up slightly, border color intensify
- Active (dragging): Pulsing glow, background color change

#### 3. File Cards
- Rounded rectangle with glass effect
- File type icon (dynamic based on extension)
- File name (truncated if too long)
- File size
- Remove button (X) with hover effect
- Staggered entrance animation

#### 4. Merge Options Panel
- Toggle for: Create ZIP (default) / Concatenate (for text files)
- File order controls (drag to reorder)
- "Select All" / "Clear All" buttons

#### 5. Action Buttons
- **Merge Button**: Large, gradient background, glow effect on hover
- **Reset Button**: Secondary style, outlined

#### 6. Success/Error Messages
- Toast notifications
- Slide-in animation from top-right
- Color-coded (green for success, red for error)

## 3. Functionality Specification

### Core Features
1. **File Upload**
   - Drag and drop support
   - Click to browse file dialog
   - Multiple file selection
   - Accept any file type

2. **File Management**
   - Display list of uploaded files
   - Show file name, size, type icon
   - Remove individual files
   - Clear all files

3. **File Merging**
   - Create ZIP archive (default)
   - For text files: Option to concatenate into single file
   - Automatic download of merged result

4. **Animations**
   - Page load animations
   - File add/remove animations
   - Button hover effects
   - Background particle effects

### User Interactions
1. Drag files over drop zone → Visual feedback
2. Drop files → Files appear in list with animation
3. Click file X → File removed with fade-out
4. Click Merge → Processing animation → Download starts
5. Click Reset → All files cleared

### Edge Cases
- No files selected: Disable merge button
- Single file: Allow merge (creates single-file ZIP)
- Large files: Show loading state
- Invalid files: Show error toast

## 4. Acceptance Criteria

### Visual Checkpoints
- [ ] Header displays with gradient text and glass effect
- [ ] Drop zone has animated gradient border
- [ ] Background has floating particle animation
- [ ] File cards display with glassmorphism effect
- [ ] Buttons have glow and hover animations
- [ ] Responsive on mobile, tablet, desktop

### Functional Checkpoints
- [ ] Can drag and drop files
- [ ] Can click to browse files
- [ ] Files display in list with correct info
- [ ] Can remove individual files
- [ ] Can clear all files
- [ ] Merge creates ZIP download
- [ ] Success/error toasts appear correctly

## 5. Technical Implementation

### Dependencies (CDN)
- JSZip: For creating ZIP archives
- Google Fonts: Outfit font family

### File Structure
```
file-merger/
├── index.html
├── styles.css
├── script.js
└── SPEC.md
```

