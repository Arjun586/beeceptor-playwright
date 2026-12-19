
import WebSocket from 'ws';

// Set reasonable time limits for WebSocket operations.
const CONNECTION_TIMEOUT = 10000;
const RESPONSE_TIMEOUT = 10000;
const CLOSE_TIMEOUT = 2000;

// Define the greeting request.
const GREETING_REQUEST = {
    op: 'greet',
    name: 'Arjun',
    topic: 'WebSocket'
};

// Close the WebSocket gracefully, with a timeout fallback.
async function closeWebSocket(socket) {
    if (!socket || socket.readyState === WebSocket.CLOSED) {
        return;
    }

    await new Promise(resolve => {
        let timer;

        // Finish cleanup only once.
        const finish = () => {
            clearTimeout(timer);
            resolve();
        };

        socket.once('close', finish);

        // Force-close if graceful closure takes too long.
        timer = setTimeout(() => {
            socket.terminate();
            finish();
        }, CLOSE_TIMEOUT);

        if (socket.readyState === WebSocket.OPEN) {
            socket.close(1000, 'Greeting test completed');
        } else if (socket.readyState === WebSocket.CONNECTING) {
            socket.terminate();
        }
    });
}

// Connect to Beeceptor and execute the greeting request.
export async function runGreetingTest(websocketUrl) {
    // Validate the dynamically supplied WebSocket URL.
    if (
        typeof websocketUrl !== 'string' ||
        !websocketUrl.startsWith('wss://')
    ) {
        throw new Error('A valid WSS WebSocket URL is required.');
    }

    let socket;

    try {
        const response = await new Promise((resolve, reject) => {
            let settled = false;
            let connectionTimer;
            let responseTimer;

            // Resolve or reject only once.
            const finish = (error, data) => {
                if (settled) return;

                settled = true;

                clearTimeout(connectionTimer);
                clearTimeout(responseTimer);

                if (error) reject(error);
                else resolve(data);
            };

            // Establish the real Beeceptor connection.
            socket = new WebSocket(websocketUrl);

            // Handle connection timeout.
            connectionTimer = setTimeout(() => {
                finish(new Error('WebSocket connection timed out.'));
            }, CONNECTION_TIMEOUT);

            socket.once('open', () => {
                clearTimeout(connectionTimer);

                console.log('Connected to Beeceptor WebSocket.');

                // Start waiting for the greeting response.
                responseTimer = setTimeout(() => {
                    finish(new Error('Greeting response timed out.'));
                }, RESPONSE_TIMEOUT);

                // Send the greeting request.
                socket.send(
                    JSON.stringify(GREETING_REQUEST),
                    error => {
                        if (error) {
                            finish(new Error(
                                `Failed to send greeting: ${error.message}`
                            ));
                        }
                    }
                );

                console.log('Greeting request sent.');
            });

            // Handle messages received from Beeceptor.
            socket.on('message', (data, isBinary) => {
                if (isBinary) {
                    finish(new Error('Received an unexpected binary message.'));
                    return;
                }

                const message = data.toString();

                // Ignore the existing connection notification.
                if (message.trim() === 'Connection Established') {
                    console.log('Ignored connection notification.');
                    return;
                }

                // Parse the actual JSON response.
                try {
                    const parsedResponse = JSON.parse(message);
                    finish(null, parsedResponse);
                } catch {
                    finish(new Error(
                        `Beeceptor returned invalid JSON: ${message}`
                    ));
                }
            });

            // Handle connection errors.
            socket.once('error', error => {
                finish(new Error(
                    `WebSocket error: ${error.message}`
                ));
            });

            // Detect unexpected connection closure.
            socket.once('close', (code, reason) => {
                if (!settled) {
                    finish(new Error(
                        `Connection closed before response. Code: ${code}, ` +
                        `Reason: ${reason.toString()}`
                    ));
                }
            });
        });

        console.log('Greeting response received:', response);

        return response;

    } finally {
        // Always close the WebSocket, even when an error occurs.
        await closeWebSocket(socket);

        console.log('WebSocket connection closed.');
    }
}
