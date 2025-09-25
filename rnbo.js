// Exemple wrapper RNBO
// Ici on suppose que `device` est créé ailleurs et importé

import RNBO, { MIDIEvent } from "@rnbo/js";
const { TimeNow, MessageEvent } = RNBO;

let device = null;

export function initRNBO(rnboDevice) {
    device = rnboDevice;
}

export function rnboEvent(type, payload) {
    if (!device) throw new Error("RNBO device non initialisé");
    device.scheduleEvent(new MessageEvent(TimeNow, type, payload));
    console.log("MessageEvent :", type, payload);
}

export function NoteOn(midiChannel, note, velocity) {
    // Format a MIDI message payload, this constructs a MIDI note-on event
    const noteOnMessage = [
        144 + midiChannel, // Code for a note on: 10010000 & MIDI channel (0-15)
        note, // MIDI Note
        velocity // MIDI Velocity
    ];

    let midiPort = 0;

    // When scheduling an event, use the current audio context time
    // multiplied by 1000 (converting seconds to milliseconds)
    let event = new MIDIEvent(audioContext.currentTime * 1000, midiPort, noteOnMessage);

    device.scheduleEvent(event);
}

export function NoteOff(midiChannel, note, velocity) {
    // Format a MIDI message payload
    let noteOffMessage = [
        128 + midiChannel, // Code for a note off: 10000000 & MIDI channel (0-15)
        note, // MIDI Note ==> C4 ??
        velocity // MIDI Velocity
    ];

    let midiPort = 0;
    let noteOffEvent = new MIDIEvent(audioContext.currentTime * 1000, midiPort, noteOffMessage);

    device.scheduleEvent(noteOffEvent);
}

// Fonction utilitaire pour clamp + normaliser
function normalizeCC(value) {

    // Si c'est entre 0.0 et 1.0 → on mappe à 0–127
    if (value >= 0.0 && value <= 100.0) {
        return Math.round(value * 127);
    }

    // Sinon → clamp
    return Math.max(0, Math.min(127, Math.round(value)));
}

// Envoi générique d’un CC
export function CC(midiChannel, controller, controller_value) {
    const chan = Math.max(0, Math.min(15, midiChannel));
    const ctrl = Math.max(0, Math.min(127, controller));
    const value = normalizeCC(controller_value);

    const ccMessage = [
        0xB0 + chan, // status byte
        ctrl,
        value
    ];

    const midiPort = 0;
    const timestamp = audioContext.currentTime * 1000;

    const ccEvent = new MIDIEvent(timestamp, midiPort, ccMessage);
    device.scheduleEvent(ccEvent);
}

// Helper XY → envoie X sur CC 12 et Y sur CC 13
export function CCXY(midiChannel, x, y) {
    CC(midiChannel, 12, x);
    CC(midiChannel, 13, y);
}
