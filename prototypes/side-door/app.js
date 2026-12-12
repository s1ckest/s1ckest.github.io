'use strict';

const routes = {
 B: {
  name: 'Courtyard door', length: 72,
  map: 'From the ticket kiosk, the route turns at the blue courtyard sign and ends at Door B.',
  steps: [
   ['Ticket kiosk', 'Face the ticket hall. Follow the courtyard wall on your right.'],
   ['Blue courtyard sign', 'At the blue COURTYARD sign, turn right into the passage.'],
   ['Door B', 'Look for the yellow double doors and the B plate. Press the access button on the left.']
  ],
  door: 'Door B has yellow double doors below a COURTYARD sign. The access button is on the left.'
 },
 C: {
  name: 'Workshop door', length: 94,
  map: 'From the ticket kiosk, follow the forecourt past the bicycle racks and around the workshop to Door C.',
  steps: [
   ['Ticket kiosk', 'Face the ticket hall, then take the forecourt path to the right.'],
   ['Bike racks', 'Pass the racks, then follow the path left around the workshop.'],
   ['Door C', 'Look for the dark double doors and the C plate. Press the access button on the left.']
  ],
  door: 'Door C has dark double doors below a WORKSHOP sign. The access button is on the left.'
 }
};
const statuses = {
 normal: ['Door B open', 'Venue staff checked at 6:20 p.m.'],
 closure: ['Door B closed', 'Venue staff updated this at 6:24 p.m. Door C was open when checked.'],
 offline: ['Offline · door status unconfirmed', 'Route saved at 6:20 p.m. Conditions may have changed.']
};
const params = new URLSearchParams(window.location.search);
const requestedScenario = params.get('scenario');
const state = {
 scenario: Object.hasOwn(statuses, requestedScenario) ? requestedScenario : 'normal',
 route: 'B',
 step: 0,
 view: params.get('view') === 'directions' ? 'directions' : 'map',
 confirmAlternate: false,
 arrived: false
};
const status = document.querySelector('#status');
const kicker = document.querySelector('#app-kicker');
const title = document.querySelector('#route-title');
const meta = document.querySelector('#route-meta');
const view = document.querySelector('#view');
const actions = document.querySelector('#route-actions');
const announcement = document.querySelector('#announcement');
const tabs = [...document.querySelectorAll('[data-view]')];

function action(command, label, secondary = false) {
 return '<button type="button" class="action' + (secondary ? ' secondary' : '') +
  '" data-command="' + command + '">' + label + '</button>';
}

function landmark(step, index) {
 return '<span class="step-number" aria-hidden="true">' + (index + 1) + '</span>' +
  '<div><strong>' + step[0] + '</strong><p>' + step[1] + '</p></div>';
}

function drawing(route) {
 return '<figure class="door door-' + state.route.toLowerCase() + '"><img src="doors.svg" alt="' + route.door +
  '"><figcaption>Entrance illustration · Dimensions and threshold unconfirmed.</figcaption></figure>';
}

function updateStatus(scenario) {
 status.className = 'status ' + scenario;
 const [heading, details] = statuses[scenario];
 status.innerHTML = '<strong>' + heading + '</strong>' + details;
}

function render({ focusTitle = false, say = '' } = {}) {
 const route = routes[state.route];
 const blocked = state.scenario === 'closure' && state.route === 'B';
 const step = route.steps[state.step];
 kicker.textContent = state.arrived ? 'ARRIVAL' : state.route === 'C' ? 'ALTERNATE STEP-FREE ROUTE' : 'STEP-FREE ROUTE';
 title.textContent = state.arrived ? 'You’re at Door ' + state.route : route.name + ' ' + state.route;
 meta.textContent = state.arrived ? 'Show your ticket inside.' : route.length + ' m from the ticket kiosk · Step-free';
 tabs[0].closest('nav').hidden = state.arrived;
 tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.view === state.view)));

 if (state.arrived) {
  view.innerHTML = drawing(route);
 } else if (state.view === 'map') {
  view.innerHTML = '<figure class="detail-map' + (blocked ? ' unavailable' : '') + '"><img src="map-' + state.route.toLowerCase() + '.svg" alt="' + (blocked ? 'Closed route to Door B. Use the Door C alternate.' : route.map) +
   '"><figcaption>' + (blocked ? 'CLOSED ROUTE · DOOR B' : 'FIXED MAP · NOT TO SCALE') + '</figcaption></figure>' +
   (blocked ? '' : '<div class="checkpoint">' + landmark(step, state.step) + '</div>');
  if (state.step === 2) view.innerHTML += drawing(route);
 } else {
  view.innerHTML = '<ol class="steps" aria-label="Written directions">' + route.steps.map((item, index) =>
   '<li' + (index === state.step && !blocked ? ' aria-current="step"' : '') + '>' + landmark(item, index) + '</li>'
  ).join('') + '</ol>' + drawing(route);
 }

 let controls;
 if (state.arrived) {
  controls = action('restart', 'Back to the ticket kiosk');
 } else if (state.confirmAlternate) {
  controls = '<p class="help">These directions begin at the ticket kiosk. If you’re elsewhere, return to the kiosk or ask a member of staff.</p>' +
   action('alternate', 'I’m at the kiosk · Start Door C') + action('cancel', 'Cancel', true);
 } else if (blocked) {
  controls = action('prepare', 'View alternate · Door C · 94 m');
 } else {
  const nextLabel = state.step < 2 ? 'Next · ' + route.steps[state.step + 1][0] : 'I’m at Door ' + state.route;
  controls = action('next', nextLabel);
  if (state.route === 'B' && state.scenario === 'offline') controls += action('prepare', 'View saved alternate · Door C', true);
  if (state.step > 0) controls += action('previous', 'Previous landmark', true);
  if (state.route === 'C' && state.scenario === 'offline') controls += action('restart', 'Return to saved Door B route', true);
 }
 const support = state.scenario === 'offline' ?
  'If the entrance is shut, ask at the staffed ticket hall.' : 'Need help? Ask a member of staff at the ticket hall.';
 actions.innerHTML = '<div class="actions">' + controls + '</div><p class="help">' + support + '</p>';
 if (focusTitle) title.focus({ preventScroll: true });
 if (say) announcement.textContent = say;
}

function restart() {
 state.route = 'B';
 state.step = 0;
 state.confirmAlternate = false;
 state.arrived = false;
}

document.querySelectorAll('[name="scenario"]').forEach(input => {
 input.checked = input.value === state.scenario;
 input.addEventListener('change', () => {
  state.scenario = input.value;
  restart();
  updateStatus(state.scenario);
  render();
 });
});

tabs.forEach(tab => tab.addEventListener('click', () => {
 state.view = tab.dataset.view;
 render();
}));

actions.addEventListener('click', event => {
 const command = event.target.closest('button')?.dataset.command;
 if (!command) return;

 let message;
 switch (command) {
  case 'prepare':
   state.confirmAlternate = true;
   break;
  case 'cancel':
   state.confirmAlternate = false;
   break;
  case 'alternate':
   state.route = 'C';
   state.step = 0;
   state.confirmAlternate = false;
   break;
  case 'next':
   if (state.step === 2) state.arrived = true;
   else {
    state.step += 1;
    message = routes[state.route].steps[state.step].join('. ');
   }
   break;
  case 'previous':
   state.step -= 1;
   message = routes[state.route].steps[state.step].join('. ');
   break;
  case 'restart':
   restart();
   break;
 }
 render({ focusTitle: !message, say: message });
 if (message || command === 'prepare' || command === 'cancel') {
  actions.querySelector('button')?.focus({ preventScroll: true });
 }
});

function captureBoard() {
 const app = document.querySelector('.device');
 const board = document.createElement('main');
 board.className = 'capture-board';
 board.innerHTML = '<header><p class="label">SIDE DOOR / JOINERY ARTS CENTRE</p><h1>Arrival states</h1>' +
  '<p>The same landmarks carry through the normal route, detour and offline instructions.</p></header><div class="capture-grid"></div>';
 const columns = [
  ['Primary · 72 m', 'normal', 'B', 0, 'map'],
  ['Closure · Detour offered', 'closure', 'B', 0, 'map'],
  ['Alternate · 94 m', 'closure', 'C', 0, 'map'],
  ['Offline · Directions saved', 'offline', 'B', 2, 'directions']
 ];
 columns.forEach(([label, scenario, route, step, format]) => {
  Object.assign(state, { scenario, route, step, view: format });
  updateStatus(scenario);
  render();
  const column = document.createElement('section');
  const heading = document.createElement('h2');
  heading.className = 'label';
  heading.textContent = label;
  const snapshot = app.cloneNode(true);
  snapshot.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
  snapshot.querySelectorAll('button').forEach(button => { button.tabIndex = -1; });
  column.append(heading, snapshot);
  board.querySelector('.capture-grid').append(column);
 });
 document.body.replaceChildren(board);
}

if (params.get('capture') === 'board') {
 captureBoard();
} else {
 updateStatus(state.scenario);
 render();
}
