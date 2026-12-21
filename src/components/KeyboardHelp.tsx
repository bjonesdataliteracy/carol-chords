import { Modal } from './Modal';

const KEYS: [string, string][] = [
  ['→  /  ←', 'Next / previous page (in scroll mode: next / previous section)'],
  ['Page Down  /  Page Up', 'Next / previous song'],
  ['↓  /  ↑', 'Scroll (scroll mode)'],
  ['Space', 'Next page (pages mode) · start / pause auto-scroll (scroll mode)'],
  ['F', 'Full screen on / off'],
  ['+  /  −', 'Transpose chord shapes up / down a semitone'],
  ['0', 'Reset to the original key'],
  ['C', 'Show / hide chords'],
  ['Esc', 'Close a panel · leave full screen'],
  ['?', 'This help'],
];

export function KeyboardHelp({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Keyboard & TV tips" onClose={onClose}>
      <table className="keys">
        <tbody>
          {KEYS.map(([k, v]) => (
            <tr key={k}>
              <th scope="row">
                <kbd>{k}</kbd>
              </th>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Putting it on the TV</h3>
      <ul className="plain">
        <li>
          <strong>AirPlay:</strong> Control Center → Screen Mirroring → choose the TV. For the best fit, pick
          “Mirror Built-in Display” or set the Mac to the TV’s resolution.
        </li>
        <li>
          <strong>HDMI:</strong> plug in, then System Settings → Displays → choose the TV → “Use as: Mirror for Built-in Display”.
        </li>
        <li>
          Press <kbd>F</kbd> for full screen. A wireless keyboard or trackpad lets someone else turn the pages
          while you play.
        </li>
        <li>Key and capo choices are remembered per song; text size and chord visibility are remembered for all songs.</li>
      </ul>
    </Modal>
  );
}
