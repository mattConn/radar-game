# Radar Game

A browser-based submarine/ship combat game using HTML5 Canvas, inspired by classic radar submarine games.

## Game Description

Players control a ship in the center of a radar screen and must destroy enemy ships by predicting their movement patterns. Enemy ships only appear as blips on the radar during periodic sweeps, fading out between pings. Players must anticipate enemy positions and fire missiles at where they think the ships will be.

## Files

- `index.html` - Main HTML file with canvas setup (800x430px)
- `game.js` - Complete game logic and rendering

## Current Features

### Core Gameplay
- Player ship positioned at center of radar screen (white ellipse)
- Enemy ships spawn from edges and move horizontally or vertically
- Radar sweep reveals enemy positions every 1.5 seconds
- Enemy blips fade out between radar sweeps
- Click to target and launch missiles from player ship
- Hit detection with 30px radius
- Score tracking

### Visual Effects
- Black background with green radar aesthetic
- Rotating green radar sweep line (extends beyond canvas)
- Enemy ships appear as green ellipses that fade after radar ping
- Enemy positions are frozen on screen at last detected position (even though they're still moving)
- White crosshair lines (vertical/horizontal) follow mouse cursor and extend beyond canvas
- Blinking white target reticles show missile destinations
- Hit enemies blink 4 times before being destroyed

### Game Mechanics
- Enemies spawn from 4 edges (top/right/bottom/left) with random velocities (0.5-1.5 px/frame)
- Up to 6 enemies can be active at once
- Enemies are removed when they go off-screen or are destroyed
- Radar interval: 1500ms (1.5 seconds)
- Target crosshair blink speed: 100ms
- Enemy fade speed: 0.001 per deltaTime
- Hit blink duration: 150ms per phase (8 phases = 4 full blinks)

## Code Architecture

### Classes

**Enemy**
- Properties: position (x, y), velocity (vx, vy), opacity, lastSeenX/Y, isHit, hitBlinkTime
- Methods: `update()`, `draw()`, `reveal()`, `markAsHit()`, `isBlinkComplete()`, `isOffScreen()`
- Ships continue moving even when not visible (true position vs displayed position)

**Target**
- Properties: position (x, y), blinkTime, size
- Methods: `update()`, `draw()`
- Blinking crosshair marker at click position

**Missile**
- Properties: position (x, y), velocity (vx, vy), target position, distance tracking
- Methods: `update()`, `draw()`, `hasReachedTarget()`
- Travels from center to click position at constant speed

### Game State
- Score counter
- Radar angle and rotation speed (0.02 rad/frame)
- Arrays for enemies, targets, missiles
- Last radar sweep timestamp
- Mouse position (mouseX, mouseY)

## Visual Reference

The game follows a classic green-on-black radar aesthetic:
- Reference images used: Desktop screenshots showing radar sweep, enemy blips, and targeting system
- Canvas size: 800x430 (wide aspect ratio)
- All green elements use `#0f0` or `rgba(0, 255, 0, ...)`
- White elements: player ship, crosshairs, target markers

## To Run

Open `index.html` in a web browser. No build process or dependencies required.

## Potential Future Enhancements

- Difficulty progression (faster enemies, more enemies)
- Limited missiles/reload mechanic
- Different enemy types (different speeds, sizes)
- Sound effects (radar ping, missile launch, explosions)
- Game over condition (enemy reaches center)
- High score persistence
- Multiple difficulty levels
- Power-ups or special weapons
