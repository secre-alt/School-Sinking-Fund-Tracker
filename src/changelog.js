// Newest first. Add an entry here (and run `npm version minor`) whenever people should hear about a change.
import { version } from '../package.json';

export const currentVersion = version;

export const changelog = [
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
