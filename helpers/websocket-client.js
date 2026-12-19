import WebSocket from 'ws';

const CONNECTION_TIMEOUT = 10000;
const RESPONSE_TIMEOUT = 10000;
const CLOSE_TIMEOUT = 2000;

// Close the WebSocket gracefully, with a forced fallback if it hangs.
async function closeWebSocket(socket) {
    if (!socket || socket.readyState === WebSocket.CLOSED) {
        return;
    }

    await new Promise(resolve => {
        let timer;

        const finish = () => {
            clearTimeout(timer);
            resolve();
        };

        socket.once('close', finish);

        timer = setTimeout(() => {
            socket.terminate();
            finish();
        }, CLOSE_TIMEOUT);

        if (socket.readyState === WebSocket.OPEN) {
            socket.close(1000, 'Test completed');
        } else if (socket.readyState === WebSocket.CONNECTING) {
            socket.terminate();
        }
    });
}

// Connect to Beeceptor, send a JSON payload, and return the parsed JSON response.
export async function sendWebSocketMessage(websocketUrl, payload) {
    if (
        typeof websocketUrl !== 'string' ||
        !websocketUrl.startsWith('wss://')
    ) {
        throw new Error('A valid WSS WebSocket URL is required.');
    }

    if (payload === undefined || payload === null) {
        throw new Error('A JSON payload is required.');
    }

    let socket;

    try {
        const response = await new Promise((resolve, reject) => {
            let settled = false;
            let connectionTimer;
            let responseTimer;

            const finish = (error, data) => {
                if (settled) return;

                settled = true;
                clearTimeout(connectionTimer);
                clearTimeout(responseTimer);

                if (error) reject(error);
                else resolve(data);
            };

            socket = new WebSocket(websocketUrl);

            connectionTimer = setTimeout(() => {
                finish(new Error('WebSocket connection timed out.'));
            }, CONNECTION_TIMEOUT);

            socket.once('open', () => {
                clearTimeout(connectionTimer);
                console.log('Connected to Beeceptor WebSocket.');

                responseTimer = setTimeout(() => {
                    finish(new Error('WebSocket response timed out.'));
                }, RESPONSE_TIMEOUT);

                socket.send(JSON.stringify(payload), error => {
                    if (error) {
                        finish(new Error(
                            `Failed to send WebSocket message: ${error.message}`
                        ));
                    }
                });

                console.log('WebSocket request sent.');
            });

            socket.on('message', (data, isBinary) => {
                if (isBinary) {
                    finish(new Error('Received an unexpected binary message.'));
                    return;
                }

                const message = data.toString();

                try {
                    finish(null, JSON.parse(message));
                } catch {
                    finish(new Error(
                        `Beeceptor returned invalid JSON: ${message}`
                    ));
                }
            });

            socket.once('error', error => {
                finish(new Error(`WebSocket error: ${error.message}`));
            });

            socket.once('close', (code, reason) => {
                if (!settled) {
                    finish(new Error(
                        `Connection closed before response. Code: ${code}, ` +
                        `Reason: ${reason.toString()}`
                    ));
                }
            });
        });

        console.log('WebSocket response received:', response);

        return response;
    } finally {
        await closeWebSocket(socket);
        console.log('WebSocket connection closed.');
    }
}
