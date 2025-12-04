
import { Injectable, signal } from '@angular/core';

// Declaración para que TypeScript reconozca la API de reconocimiento de voz del navegador.
declare var webkitSpeechRecognition: any;

@Injectable({ providedIn: 'root' })
export class SpeechService {
  private recognition: any;
  private synthesis = window.speechSynthesis;
  private paisaVoice = signal<SpeechSynthesisVoice | undefined>(undefined);

  constructor() {
    // La API de reconocimiento de voz puede no estar disponible en todos los navegadores.
    if ('webkitSpeechRecognition' in window) {
      this.recognition = new webkitSpeechRecognition();
      this.recognition.continuous = false; // Solo captura una frase a la vez.
      this.recognition.lang = 'es-CO'; // Especificamos español de Colombia.
      this.recognition.interimResults = false; // No nos interesan resultados parciales.
    } else {
      console.error('La API de reconocimiento de voz no es compatible con este navegador.');
    }
  }

  // Se debe llamar a este método una vez al inicio para cargar las voces disponibles.
  async init(): Promise<void> {
    if (this.paisaVoice()) {
      return;
    }
    
    return new Promise((resolve) => {
        const loadVoices = () => {
            const voices = this.synthesis.getVoices();
            if (voices.length > 0) {
              // Buscamos la mejor voz disponible. Idealmente una de Colombia.
              // La disponibilidad de voces depende del sistema operativo y navegador del usuario.
              let selectedVoice = voices.find(voice => voice.lang === 'es-CO');
              if (!selectedVoice) {
                selectedVoice = voices.find(voice => voice.lang.startsWith('es-'));
              }
              if (!selectedVoice) {
                selectedVoice = voices.find(voice => voice.default && voice.lang.startsWith('es'));
              }
              this.paisaVoice.set(selectedVoice);
              console.log('Voz seleccionada:', selectedVoice?.name, selectedVoice?.lang);
              resolve();
            }
        };

        if (this.synthesis.getVoices().length > 0) {
            loadVoices();
        } else {
            this.synthesis.onvoiceschanged = loadVoices;
        }
    });
  }

  // Convierte un texto a voz.
  speak(text: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.synthesis.speaking) {
        console.warn('Speech synthesis is already speaking.');
        this.synthesis.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = this.paisaVoice()!;
      utterance.pitch = 1;
      utterance.rate = 1;
      utterance.volume = 1;

      utterance.onend = () => resolve();
      utterance.onerror = (event) => reject(event);

      this.synthesis.speak(utterance);
    });
  }

  // Escucha al usuario y devuelve el texto transcrito.
  listen(): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this.recognition) {
        return reject('Reconocimiento de voz no disponible.');
      }
      
      this.recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        resolve(transcript);
      };

      this.recognition.onerror = (event: any) => {
        if (event.error === 'no-speech' || event.error === 'audio-capture') {
            reject('No se detectó voz o hubo un problema con el micrófono.');
        } else {
            reject(event.error);
        }
      };

      this.recognition.start();
    });
  }
  
  // Detiene cualquier proceso en curso (hablar o escuchar).
  stop() {
    if (this.synthesis.speaking) {
      this.synthesis.cancel();
    }
    if (this.recognition) {
       this.recognition.stop();
    }
  }
}
