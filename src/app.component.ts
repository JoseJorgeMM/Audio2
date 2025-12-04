
import { Component, ChangeDetectionStrategy, signal, inject, ViewChild, ElementRef, AfterViewChecked, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GeminiService } from './services/gemini.service';
import { SpeechService } from './services/speech.service';

type Status = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking' | 'error';
type TranscriptMessage = { author: 'user' | 'agent', text: string };

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent implements AfterViewChecked {
  geminiService = inject(GeminiService);
  speechService = inject(SpeechService);

  status = signal<Status>('idle');
  errorMessage = signal<string>('');
  transcript = signal<TranscriptMessage[]>([]);

  @ViewChild('transcriptContainer') private transcriptContainer!: ElementRef;

  private isConversationActive = false;

  constructor() {
    this.geminiService.initializeChat();
    effect(() => {
        if (this.transcript().length > 0) {
            this.scrollToBottom();
        }
    });
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  private scrollToBottom(): void {
    try {
      if (this.transcriptContainer) {
        this.transcriptContainer.nativeElement.scrollTop = this.transcriptContainer.nativeElement.scrollHeight;
      }
    } catch (err) {
      console.error('Could not scroll to bottom:', err);
    }
  }

  async startCall() {
    this.isConversationActive = true;
    this.status.set('connecting');
    this.transcript.set([]);
    
    try {
        await this.speechService.init();
        const greeting = "Hola, soy Ana, tu asesora de inteligencia artificial. ¿Contame en qué te puedo ayudar hoy, pues?";
        this.updateTranscript('agent', greeting);
        await this.speechService.speak(greeting);
        
        if(this.isConversationActive) {
            this.conversationLoop();
        }

    } catch (error) {
        console.error('Error starting call:', error);
        this.handleError('No se pudo iniciar el servicio de voz. Por favor, revisa los permisos del micrófono.');
    }
  }

  async conversationLoop() {
    while (this.isConversationActive) {
        try {
            this.status.set('listening');
            const userText = await this.speechService.listen();
            if (!this.isConversationActive) break;

            this.updateTranscript('user', userText);
            
            this.status.set('thinking');
            const agentResponse = await this.geminiService.getAgentResponse(userText);
            if (!this.isConversationActive) break;

            this.updateTranscript('agent', agentResponse);

            this.status.set('speaking');
            await this.speechService.speak(agentResponse);

        } catch (error) {
            console.error('Error in conversation loop:', error);
            const friendlyError = "Lo siento, tuve un problema. ¿Podrías repetirlo, por favor?";
            this.updateTranscript('agent', friendlyError);
            await this.speechService.speak(friendlyError).catch(e => console.error("Speech error after loop error", e));
        }
    }
  }
  
  hangUp() {
    this.isConversationActive = false;
    this.speechService.stop();
    this.status.set('idle');
    this.transcript.set([]);
  }

  resetCall() {
    this.hangUp();
    this.startCall();
  }

  private updateTranscript(author: 'user' | 'agent', text: string) {
    this.transcript.update(current => [...current, { author, text }]);
  }

  private handleError(message: string) {
    this.isConversationActive = false;
    this.status.set('error');
    this.errorMessage.set(message);
  }
}
