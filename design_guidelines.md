# Design Guidelines: Spotify Tinder-Style Playlist Maker

## Design Approach
**Reference-Based Approach**: Drawing inspiration from Tinder's card-swiping interaction model combined with Spotify's bold, music-first aesthetic. This is a mobile-first, gesture-driven application where visual appeal and intuitive interactions are paramount.

## Core Design Principles
- **Music-First**: Album artwork and visual hierarchy emphasize the musical content
- **Gesture-Driven**: Swipe interactions feel natural, responsive, and satisfying
- **Spotify DNA**: Maintain Spotify's bold, confident brand aesthetic
- **Immediate Clarity**: Users instantly understand how to interact with cards

## Typography
- **Primary Font**: Circular (Spotify's brand font) via CDN, fallback to system sans-serif
- **Hierarchy**:
  - Song titles: Bold, 24px (mobile), 28px (tablet+)
  - Artist names: Medium, 18px (mobile), 20px (tablet+)
  - UI labels: Regular, 14px
  - Action hints: Regular, 12px, uppercase with letter-spacing

## Layout System
**Spacing**: Use Tailwind units of 2, 4, 6, and 8 for consistency
- Card padding: p-6
- Element gaps: gap-4
- Screen margins: px-4 (mobile), px-6 (tablet+)
- Vertical rhythm: my-6 to my-8

## Component Library

### A. Card Stack Interface
- **Song Card**: Full-width card with rounded-3xl corners, elevated shadow
  - Album artwork: Square, full-bleed at top of card (aspect-square)
  - Song info overlay: Positioned at bottom with gradient backdrop blur
  - Card dimensions: 85vw max-width, centered on screen
  - Stack depth: Show 2-3 cards behind active card with scale/opacity transforms

### B. Navigation
- **Top Bar**: Fixed header with transparent background initially, solid on scroll
  - Left: Back button/menu icon (Heroicons)
  - Center: Playlist name (truncated)
  - Right: Settings icon
  - Height: h-16

### C. Controls & Actions
- **Swipe Indicators**: Appear on card during drag
  - Left side: Red "Skip" indicator with X icon
  - Right side: Green "Add" indicator with + icon
  - Opacity increases with swipe distance
  
- **Action Buttons**: Circular buttons below card (fallback for non-swipe)
  - Skip button (left): Large circular button with X icon
  - Add button (right): Large circular button with + icon
  - Button size: w-16 h-16
  - Icon size: w-8 h-8

### D. Additional Components
- **Audio Preview Control**: Compact play/pause button on card
  - Position: Bottom-right of album artwork
  - Style: Small circular button with blur backdrop
  
- **Progress Indicator**: Thin bar showing playlist building progress
  - Position: Below header
  - Shows: X songs added / Target goal

- **Empty State**: When no more recommendations
  - Icon: Musical note (Heroicons)
  - Message: "No more songs to discover"
  - CTA: "Adjust filters" or "Start over"

### E. Playlist Selection Screen
- **Playlist Grid**: Grid of user's playlists
  - Layout: 2 columns on mobile, 3-4 on tablet+
  - Each cell: Playlist cover, name, track count
  - Tap to select as target playlist

### F. Onboarding/Tutorial
- **First Use**: Overlay showing swipe gestures
  - Animated hand cursor demonstrating swipe
  - Brief text: "Swipe right to add, left to skip"
  - Dismiss button

## Animations
- **Card Swipes**: Smooth spring animation with rotation during drag
- **Card Stack**: Subtle scale-up animation when card is removed
- **Button Feedback**: Scale down on press (scale-95)
- **Transitions**: Use duration-200 to duration-300 for most interactions

## Images
- **Album Artwork**: Primary visual element, loaded from Spotify API
  - Display: Square, full-width at top of card
  - Fallback: Gradient placeholder if image fails to load
- **Playlist Covers**: Smaller thumbnails in playlist selection grid

## Accessibility
- Maintain 4.5:1 contrast ratio for text overlays on images
- Ensure swipe actions have button alternatives
- Screen reader announcements for card changes
- Focus visible states for keyboard navigation

## Mobile-First Considerations
- Primary interaction: Touch gestures (swipe)
- Viewport: Optimized for portrait orientation
- Card size: Responsive but fills most of screen height
- Single-column layout throughout
- Bottom navigation safely above gesture areas

## Key Differentiators
- **Haptic Feedback**: Subtle vibration on swipe threshold
- **Card Personality**: Each card feels substantial and interactive
- **Music Preview**: Integrated audio playback without leaving card view
- **Progressive Discovery**: Recommendations improve as user swipes