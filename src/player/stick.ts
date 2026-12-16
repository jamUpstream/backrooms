// Keep the walking band wide enough to sneak without accidentally sprinting.
export function stickKeys(x: number, y: number, running: boolean) {
  const d = Math.hypot(x, y)
  const keys = new Set<string>()
  if (d < 0.18) return keys
  if (Math.abs(x) > d * 0.38) keys.add(x < 0 ? 'KeyA' : 'KeyD')
  if (Math.abs(y) > d * 0.38) keys.add(y < 0 ? 'KeyW' : 'KeyS')
  if (d >= (running ? 0.91 : 1.12)) keys.add('ShiftLeft')
  return keys
}

export function touchHint(text: string) {
  return text
    .replace(
      /\b(Space|WASD|W|S|C|F|Mouse)\b/g,
      (key) =>
        (
          ({
            Space: 'Hand',
            WASD: 'Stick',
            W: 'Forward',
            S: 'Back',
            C: 'Crouch',
            F: 'Light',
            Mouse: 'Swipe',
          }) as Record<string, string>
        )[key],
    )
    .replace('Hold Tab', 'Hold the clipboard')
}
