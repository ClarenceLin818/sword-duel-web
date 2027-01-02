// Sound, picture, mouse and stick.

export function settingsPage({ slide, pct, pick, act, onoff }) {
  return () => ({
    h: 'Settings',
    rows: [
      slide('Everything', 'master', 0, 100, 5, pct),
      slide('Weapons and hits', 'fx', 0, 100, 5, pct),
      slide('Boss fight music', 'music', 0, 100, 5, pct),
      slide('Level sounds and music', 'place', 0, 100, 5, pct),
      pick('Graphics quality', 'qual', ['Low', 'Medium', 'High']),
      ...(document.fullscreenEnabled
        ? [
            act(
              'Full screen',
              () => {
                document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
              },
              document.fullscreenElement ? 'On' : 'Off',
            ),
          ]
        : []),
      slide('Camera shake', 'shake', 0, 100, 10, pct),
      pick('Red flash when hit', 'flash', ['Full', 'Soft']),
      slide('Health bar size', 'hud', 80, 130, 10, pct),
      pick('Camera against bosses', 'aim', ['Locked on', 'Free camera']),
      slide('Mouse speed', 'mouse', 0.3, 4, 0.1, value => (+value).toFixed(1)),
      slide('Right stick speed', 'stick', 0.3, 2, 0.1, value => (+value).toFixed(1)),
      onoff('Invert up and down', 'invert'),
      onoff('Show ping online', 'ping'),
      onoff('Show the reticle', 'ret'),
    ],
  });
}
