import Peer, { DataConnection } from 'peerjs';
import { NetworkMessage } from '../types/game';

export class PeerService {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private pingInterval: number | null = null;
  private lastPingTimestamp: number = 0;

  public isHost: boolean = false;
  public roomCode: string = '';
  public peerId: string = '';
  public latency: number = 0; // ms

  private onMessageCallback: ((msg: NetworkMessage) => void) | null = null;
  private onConnectCallback: (() => void) | null = null;
  private onDisconnectCallback: ((reason?: string) => void) | null = null;
  private onLatencyUpdateCallback: ((ms: number) => void) | null = null;

  public setCallbacks(callbacks: {
    onMessage?: (msg: NetworkMessage) => void;
    onConnect?: () => void;
    onDisconnect?: (reason?: string) => void;
    onLatencyUpdate?: (ms: number) => void;
  }) {
    if (callbacks.onMessage) this.onMessageCallback = callbacks.onMessage;
    if (callbacks.onConnect) this.onConnectCallback = callbacks.onConnect;
    if (callbacks.onDisconnect) this.onDisconnectCallback = callbacks.onDisconnect;
    if (callbacks.onLatencyUpdate) this.onLatencyUpdateCallback = callbacks.onLatencyUpdate;
  }

  private cleanId(code: string): string {
    return 'xo-cyber-' + code.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  // Create room as Host
  public async createRoom(roomCode: string): Promise<string> {
    this.cleanup();
    this.isHost = true;
    this.roomCode = roomCode;

    const hostPeerId = this.cleanId(roomCode);

    return new Promise((resolve, reject) => {
      try {
        this.peer = new Peer(hostPeerId, {
          debug: 1,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:global.stun.twilio.com:3478' }
            ]
          }
        });

        this.peer.on('open', (id) => {
          this.peerId = id;
          console.log('[P2P Host Ready] Peer ID:', id);
          resolve(id);
        });

        this.peer.on('connection', (incomingConn) => {
          console.log('[P2P Host Received Incoming Connection]:', incomingConn.peer);
          if (this.conn && this.conn.open) {
            incomingConn.close();
            return;
          }

          this.conn = incomingConn;
          this.setupConnectionListeners();
        });

        this.peer.on('error', (err: any) => {
          console.error('[PeerJS Host Error]:', err);
          if (err.type === 'unavailable-id') {
            reject(new Error('Mã phòng này đang được sử dụng. Vui lòng chọn hoặc đổi mã khác!'));
          } else {
            reject(err);
          }
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  // Join room as Guest
  public async joinRoom(roomCode: string): Promise<void> {
    this.cleanup();
    this.isHost = false;
    this.roomCode = roomCode;

    const targetHostId = this.cleanId(roomCode);

    return new Promise((resolve, reject) => {
      try {
        this.peer = new Peer({
          debug: 1,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:global.stun.twilio.com:3478' }
            ]
          }
        });

        this.peer.on('open', (id) => {
          this.peerId = id;
          console.log('[P2P Guest Connecting to]:', targetHostId, 'as', id);

          const connection = this.peer!.connect(targetHostId, {
            reliable: true
          });

          this.conn = connection;
          this.setupConnectionListeners();

          if (connection.open) {
            resolve();
          } else {
            connection.on('open', () => {
              console.log('[P2P Guest Connection Opened to Host]');
              resolve();
            });
          }
        });

        this.peer.on('error', (err) => {
          console.error('[PeerJS Guest Error]:', err);
          reject(new Error('Không thể kết nối. Mã phòng không tồn tại hoặc chủ phòng đã thoát!'));
        });

        setTimeout(() => {
          if (!this.conn || !this.conn.open) {
            reject(new Error('Hết thời gian kết nối. Vui lòng kiểm tra lại mã phòng!'));
          }
        }, 12000);
      } catch (err) {
        reject(err);
      }
    });
  }

  private setupConnectionListeners() {
    if (!this.conn) return;

    const onOpened = () => {
      console.log('[P2P Connection Established & Ready]');
      this.startPingMonitor();
      if (this.onConnectCallback) {
        this.onConnectCallback();
      }
    };

    if (this.conn.open) {
      onOpened();
    } else {
      this.conn.on('open', onOpened);
    }

    this.conn.on('data', (data: any) => {
      const msg = data as NetworkMessage;
      if (!msg) return;

      console.log('[P2P RECV]:', msg.type, msg.payload);

      if (msg.type === 'PING') {
        this.send({ type: 'PONG', payload: msg.payload });
        return;
      }

      if (msg.type === 'PONG') {
        const roundTrip = Date.now() - (msg.payload || this.lastPingTimestamp);
        this.latency = Math.max(1, Math.round(roundTrip / 2));
        if (this.onLatencyUpdateCallback) {
          this.onLatencyUpdateCallback(this.latency);
        }
        return;
      }

      if (this.onMessageCallback) {
        this.onMessageCallback(msg);
      }
    });

    this.conn.on('close', () => {
      console.log('[P2P Connection Closed]');
      this.stopPingMonitor();
      if (this.onDisconnectCallback) {
        this.onDisconnectCallback('Đối thủ đã ngắt kết nối hoặc rời phòng.');
      }
    });

    this.conn.on('error', (err) => {
      console.error('[DataConnection Error]:', err);
    });
  }

  private startPingMonitor() {
    this.stopPingMonitor();
    this.pingInterval = window.setInterval(() => {
      if (this.conn && this.conn.open) {
        this.lastPingTimestamp = Date.now();
        this.send({ type: 'PING', payload: this.lastPingTimestamp });
      }
    }, 3500);
  }

  private stopPingMonitor() {
    if (this.pingInterval !== null) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  public send(msg: NetworkMessage): boolean {
    if (this.conn && this.conn.open) {
      try {
        console.log('[P2P SEND]:', msg.type, msg.payload);
        this.conn.send(msg);
        return true;
      } catch (e) {
        console.error('[P2P Send Error]:', e);
        return false;
      }
    }
    console.warn('[P2P Send Failed]: Connection not open');
    return false;
  }

  public isConnected(): boolean {
    return Boolean(this.conn && this.conn.open);
  }

  public cleanup() {
    this.stopPingMonitor();
    if (this.conn) {
      try {
        this.conn.close();
      } catch (e) {}
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch (e) {}
      this.peer = null;
    }
    this.isHost = false;
    this.roomCode = '';
    this.latency = 0;
  }
}

export const peerService = new PeerService();
