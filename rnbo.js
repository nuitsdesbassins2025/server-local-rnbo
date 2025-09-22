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

export function playNote(midiChannel, pitch) {
    // Format a MIDI message payload, this constructs a MIDI note-on event
    let noteOnMessage = [
        144 + midiChannel, // Code for a note on: 10010000 & MIDI channel (0-15)
        pitch, // MIDI Note
        100 // MIDI Velocity
    ];

    let midiPort = 0;

    // When scheduling an event, use the current audio context time
    // multiplied by 1000 (converting seconds to milliseconds)
    let noteOnEvent = new MIDIEvent(audioContext.currentTime * 1000, midiPort, noteOnMessage);

    device.scheduleEvent(noteOnEvent);
}

export function stopNote(midiChannel, pitch) {
    // Format a MIDI message payload
    let noteOffMessage = [
        128 + midiChannel, // Code for a note off: 10000000 & MIDI channel (0-15)
        pitch, // MIDI Note ==> C4 ??
        100 // MIDI Velocity
    ];

    let midiPort = 0;
    let noteOffEvent = new MIDIEvent(audioContext.currentTime * 1000, midiPort, noteOffMessage);

    device.scheduleEvent(noteOffEvent);
}

export function CC(midiChannel, controller, controller_value) {
    // Format a MIDI message payload
    let ccMessage = [
        176 + midiChannel, //Code for a CC Message
        controller, // 12 or 13 for parameter value, 12 for x, 13 for y
        controller_value
    ];

    let midiPort = 0;
    let ccEvent = new MIDIEvent(audioContext.currentTime * 1000, midiPort, ccMessage);

    device.scheduleEvent(ccEvent);
}
