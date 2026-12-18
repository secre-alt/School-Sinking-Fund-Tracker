// Newest first. Add an entry here (and run `npm version minor`) whenever people should hear about a change.
import { version } from '../package.json';

export const currentVersion = version;

export const changelog = [
  {
    version: '1.2.0',
    date: 'December 18, 2026',
    items: [
      { title: 'Faster class list', text: 'Type a name and press Enter to add a student, or paste a whole list at once. Removing a student can be undone.' }
    ]
  },
  {
    version: '1.1.0',
    date: 'December 18, 2026',
    items: [
      { title: 'Animated characters', text: 'Your profile character now blinks and moves a little. Devices set to reduce motion show a still picture.' },
      { title: "What's new", text: 'After an update you see what changed. You can reopen the notes any time from Settings > About.' },
      { title: 'Profile ring', text: 'The profile picture in the header has a thin ring, so it looks tappable.' }
    ]
  },
  {
    version: '1.0.0',
    date: 'December 18, 2026',
    items: [
      { title: 'Update notice', text: 'A banner tells you when a new version is ready, so you no longer need to close and reopen the app.' },
      { title: 'Profile characters', text: 'Pick a cute character as your profile picture instead of drawing one.' },
      { title: 'Clearer messages', text: 'Success, error and confirmation messages now say exactly what happened, and mistakes are shown next to the field.' },
      { title: 'Smoother on phones', text: 'Settings, the bottom bar and tab changes were rebuilt to feel more natural, with a loading screen while your records open.' },
      { title: 'Get started', text: 'New first-run screens walk you through setting up your class.' }
    ]
  }
];
