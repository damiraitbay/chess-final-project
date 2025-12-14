        // Шахмат ойынының негізгі коды
        document.addEventListener('DOMContentLoaded', function() {
            // Фигуралардың символдары
            const PIECE_SYMBOLS = {
                'king': '♔',
                'queen': '♕',
                'rook': '♖',
                'bishop': '♗',
                'knight': '♘',
                'pawn': '♙'
            };

            // Шахмат тақтасының күйі
            let boardState = [];
            let selectedPiece = null;
            let validMoves = [];
            let currentPlayer = 'white';
            let gameOver = false;
            let moveHistory = [];
            let whiteTime = 30 * 60; // 30 минут секундпен
            let blackTime = 30 * 60;
            let timerInterval = null;
            let isTimedGame = true;

            // Бастапқы шахмат тақтасын құру
            function initializeBoard() {
                boardState = [];
                
                // Бастапқы орналасу
                const initialSetup = [
                    ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'],
                    ['pawn', 'pawn', 'pawn', 'pawn', 'pawn', 'pawn', 'pawn', 'pawn'],
                    ['', '', '', '', '', '', '', ''],
                    ['', '', '', '', '', '', '', ''],
                    ['', '', '', '', '', '', '', ''],
                    ['', '', '', '', '', '', '', ''],
                    ['pawn', 'pawn', 'pawn', 'pawn', 'pawn', 'pawn', 'pawn', 'pawn'],
                    ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook']
                ];

                // Тақтаны толтыру
                for (let row = 0; row < 8; row++) {
                    boardState[row] = [];
                    for (let col = 0; col < 8; col++) {
                        let piece = '';
                        let color = '';
                        
                        if (row < 2) {
                            color = 'black';
                            piece = initialSetup[row][col];
                        } else if (row > 5) {
                            color = 'white';
                            piece = initialSetup[row][col];
                        }
                        
                        boardState[row][col] = piece ? { type: piece, color: color } : null;
                    }
                }
                
                renderBoard();
                updateGameStatus();
                startTimer();
            }

            // Шахмат тақтасын рендеринг
            function renderBoard() {
                const chessboard = document.getElementById('chessboard');
                chessboard.innerHTML = '';
                
                // Файлдар белгілері (a-h)
                const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
                
                for (let row = 0; row < 8; row++) {
                    const boardRow = document.createElement('div');
                    boardRow.className = 'board-row';
                    
                    for (let col = 0; col < 8; col++) {
                        const square = document.createElement('div');
                        square.className = `board-square ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
                        square.dataset.row = row;
                        square.dataset.col = col;
                        
                        // Координаттарды қосу
                        const coordFile = document.createElement('div');
                        coordFile.className = 'coordinates coord-file';
                        coordFile.textContent = files[col];
                        
                        const coordRank = document.createElement('div');
                        coordRank.className = 'coordinates coord-rank';
                        coordRank.textContent = 8 - row;
                        
                        // Егер бірінші қатарда болса, тек файлды көрсет
                        if (row === 7) {
                            square.appendChild(coordFile);
                        }
                        
                        // Егер бірінші бағанда болса, тек рангты көрсет
                        if (col === 0) {
                            square.appendChild(coordRank);
                        }
                        
                        // Фигураны қосу
                        const piece = boardState[row][col];
                        if (piece) {
                            const pieceElement = document.createElement('div');
                            pieceElement.className = `piece-icon ${piece.color}-piece`;
                            pieceElement.textContent = PIECE_SYMBOLS[piece.type];
                            pieceElement.dataset.piece = piece.type;
                            pieceElement.dataset.color = piece.color;
                            square.appendChild(pieceElement);
                        }
                        
                        // Бөлінген шаршыны белгілеу
                        if (selectedPiece && selectedPiece.row === row && selectedPiece.col === col) {
                            square.classList.add('selected');
                        }
                        
                        // Жарамды жүрістерді белгілеу
                        const isValidMove = validMoves.some(move => move.row === row && move.col === col);
                        if (isValidMove) {
                            square.classList.add('valid-move');
                            
                            // Егер қарсылас фигурасы бар болса, ұруды белгілеу
                            if (boardState[row][col] && boardState[row][col].color !== currentPlayer) {
                                square.classList.add('capture-possible');
                            }
                        }
                        
                        square.addEventListener('click', () => handleSquareClick(row, col));
                        boardRow.appendChild(square);
                    }
                    
                    chessboard.appendChild(boardRow);
                }
            }

            // Шаршы басылған кезде
            function handleSquareClick(row, col) {
                if (gameOver) return;
                
                const clickedPiece = boardState[row][col];
                
                // Егер фигура таңдалған болса және жарамды жүріс болса
                if (selectedPiece) {
                    const isMoveValid = validMoves.some(move => move.row === row && move.col === col);
                    
                    if (isMoveValid) {
                        // Жүрісті орындау
                        makeMove(selectedPiece.row, selectedPiece.col, row, col);
                        return;
                    }
                }
                
                // Егер бос шаршы басылса немесе басқа түсті фигура басылса
                if (!clickedPiece || clickedPiece.color !== currentPlayer) {
                    selectedPiece = null;
                    validMoves = [];
                    renderBoard();
                    return;
                }
                
                // Өз фигурасын таңдау
                selectedPiece = { row, col, type: clickedPiece.type, color: clickedPiece.color };
                validMoves = calculateValidMoves(row, col, clickedPiece.type, clickedPiece.color);
                renderBoard();
                updateGameInfo(`${clickedPiece.color === 'white' ? 'Ақ' : 'Қара'} ${getPieceName(clickedPiece.type)} таңдалды`);
            }

            // Жүрісті орындау
            function makeMove(fromRow, fromCol, toRow, toCol) {
                const piece = boardState[fromRow][fromCol];
                const targetPiece = boardState[toRow][toCol];
                
                // Жүріс тарихына қосу
                const moveNotation = getMoveNotation(fromRow, fromCol, toRow, toCol, piece, targetPiece);
                moveHistory.push({
                    player: currentPlayer,
                    from: { row: fromRow, col: fromCol },
                    to: { row: toRow, col: toCol },
                    piece: piece.type,
                    notation: moveNotation
                });
                
                // Жүрісті орындау
                boardState[toRow][toCol] = piece;
                boardState[fromRow][fromCol] = null;
                
                // Пешка алмастыру (соңғы қатарға жеткен кезде)
                if (piece.type === 'pawn' && (toRow === 0 || toRow === 7)) {
                    boardState[toRow][toCol].type = 'queen'; // Әдетте пешка уәзірге айналады
                }
                
                // Жүріс тарихын жаңарту
                updateMoveHistory();
                
                // Ойыншыны ауыстыру
                currentPlayer = currentPlayer === 'white' ? 'black' : 'white';
                
                // Таңдалған фигураны және жарамды жүрістерді тазалау
                selectedPiece = null;
                validMoves = [];
                
                // Тақтаны жаңарту
                renderBoard();
                
                // Ойын күйін жаңарту
                updateGameStatus();
                
                // Матты немесе патты тексеру
                checkGameEnd();
            }

            // Жарамды жүрістерді есептеу
            function calculateValidMoves(row, col, pieceType, color) {
                const moves = [];
                
                switch (pieceType) {
                    case 'pawn':
                        calculatePawnMoves(row, col, color, moves);
                        break;
                    case 'rook':
                        calculateRookMoves(row, col, color, moves);
                        break;
                    case 'knight':
                        calculateKnightMoves(row, col, color, moves);
                        break;
                    case 'bishop':
                        calculateBishopMoves(row, col, color, moves);
                        break;
                    case 'queen':
                        calculateRookMoves(row, col, color, moves);
                        calculateBishopMoves(row, col, color, moves);
                        break;
                    case 'king':
                        calculateKingMoves(row, col, color, moves);
                        break;
                }
                
                return moves;
            }

            // Пешка жүрістерін есептеу
            function calculatePawnMoves(row, col, color, moves) {
                const direction = color === 'white' ? -1 : 1;
                const startRow = color === 'white' ? 6 : 1;
                
                // Алға бір шаршы
                if (isValidSquare(row + direction, col) && !boardState[row + direction][col]) {
                    moves.push({ row: row + direction, col });
                    
                    // Алғашқы жүрісте екі шаршы
                    if (row === startRow && !boardState[row + 2 * direction][col]) {
                        moves.push({ row: row + 2 * direction, col });
                    }
                }
                
                // Диагональда ұру
                if (isValidSquare(row + direction, col - 1) && 
                    boardState[row + direction][col - 1] && 
                    boardState[row + direction][col - 1].color !== color) {
                    moves.push({ row: row + direction, col: col - 1 });
                }
                
                if (isValidSquare(row + direction, col + 1) && 
                    boardState[row + direction][col + 1] && 
                    boardState[row + direction][col + 1].color !== color) {
                    moves.push({ row: row + direction, col: col + 1 });
                }
            }

            // Топ жүрістерін есептеу
            function calculateRookMoves(row, col, color, moves) {
                const directions = [
                    { dr: -1, dc: 0 }, // жоғары
                    { dr: 1, dc: 0 },  // төмен
                    { dr: 0, dc: -1 }, // сол
                    { dr: 0, dc: 1 }   // оң
                ];
                
                calculateSlidingMoves(row, col, color, directions, moves);
            }

            // Ат жүрістерін есептеу
            function calculateKnightMoves(row, col, color, moves) {
                const knightMoves = [
                    { dr: -2, dc: -1 }, { dr: -2, dc: 1 },
                    { dr: -1, dc: -2 }, { dr: -1, dc: 2 },
                    { dr: 1, dc: -2 }, { dr: 1, dc: 2 },
                    { dr: 2, dc: -1 }, { dr: 2, dc: 1 }
                ];
                
                for (const move of knightMoves) {
                    const newRow = row + move.dr;
                    const newCol = col + move.dc;
                    
                    if (isValidSquare(newRow, newCol)) {
                        const piece = boardState[newRow][newCol];
                        if (!piece || piece.color !== color) {
                            moves.push({ row: newRow, col: newCol });
                        }
                    }
                }
            }

            // Піл жүрістерін есептеу
            function calculateBishopMoves(row, col, color, moves) {
                const directions = [
                    { dr: -1, dc: -1 }, // сол жоғарғы диагональ
                    { dr: -1, dc: 1 },  // оң жоғарғы диагональ
                    { dr: 1, dc: -1 },  // сол төменгі диагональ
                    { dr: 1, dc: 1 }    // оң төменгі диагональ
                ];
                
                calculateSlidingMoves(row, col, color, directions, moves);
            }

            // Патша жүрістерін есептеу
            function calculateKingMoves(row, col, color, moves) {
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        if (dr === 0 && dc === 0) continue;
                        
                        const newRow = row + dr;
                        const newCol = col + dc;
                        
                        if (isValidSquare(newRow, newCol)) {
                            const piece = boardState[newRow][newCol];
                            if (!piece || piece.color !== color) {
                                moves.push({ row: newRow, col: newCol });
                            }
                        }
                    }
                }
            }

            // Сырғанау жүрістерін есептеу (топ, піл, уәзір үшін)
            function calculateSlidingMoves(row, col, color, directions, moves) {
                for (const dir of directions) {
                    let newRow = row + dir.dr;
                    let newCol = col + dir.dc;
                    
                    while (isValidSquare(newRow, newCol)) {
                        const piece = boardState[newRow][newCol];
                        
                        if (!piece) {
                            moves.push({ row: newRow, col: newCol });
                        } else {
                            if (piece.color !== color) {
                                moves.push({ row: newRow, col: newCol });
                            }
                            break;
                        }
                        
                        newRow += dir.dr;
                        newCol += dir.dc;
                    }
                }
            }

            // Шаршының жарамдылығын тексеру
            function isValidSquare(row, col) {
                return row >= 0 && row < 8 && col >= 0 && col < 8;
            }

            // Жүріс белгілеуін алу
            function getMoveNotation(fromRow, fromCol, toRow, toCol, piece, targetPiece) {
                const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
                const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
                
                const fromFile = files[fromCol];
                const fromRank = ranks[fromRow];
                const toFile = files[toCol];
                const toRank = ranks[toRow];
                
                let pieceSymbol = '';
                switch (piece.type) {
                    case 'king': pieceSymbol = 'K'; break;
                    case 'queen': pieceSymbol = 'Q'; break;
                    case 'rook': pieceSymbol = 'R'; break;
                    case 'bishop': pieceSymbol = 'B'; break;
                    case 'knight': pieceSymbol = 'N'; break;
                    // Пешка үшін символ қолданылмайды
                }
                
                let notation = pieceSymbol || '';
                notation += `${fromFile}${fromRank}`;
                
                if (targetPiece) {
                    notation = (pieceSymbol || fromFile) + 'x';
                }
                
                notation += `${toFile}${toRank}`;
                return notation;
            }

            // Фигура атын алу
            function getPieceName(pieceType) {
                const names = {
                    'king': 'Патша',
                    'queen': 'Уәзір',
                    'rook': 'Топ',
                    'bishop': 'Піл',
                    'knight': 'Ат',
                    'pawn': 'Пешка'
                };
                return names[pieceType] || pieceType;
            }

            // Ойын күйін жаңарту
            function updateGameStatus() {
                const gameStatus = document.getElementById('game-status');
                const whitePlayer = document.getElementById('white-player');
                const blackPlayer = document.getElementById('black-player');
                
                if (currentPlayer === 'white') {
                    gameStatus.textContent = 'Ақ фигуралардың жүрісі';
                    whitePlayer.classList.add('current-player');
                    blackPlayer.classList.remove('current-player');
                } else {
                    gameStatus.textContent = 'Қара фигуралардың жүрісі';
                    blackPlayer.classList.add('current-player');
                    whitePlayer.classList.remove('current-player');
                }
            }

            // Ойын ақпаратын жаңарту
            function updateGameInfo(info) {
                document.getElementById('game-info').textContent = info;
            }

            // Жүріс тарихын жаңарту
            function updateMoveHistory() {
                const movesList = document.getElementById('moves-list');
                movesList.innerHTML = '';
                
                for (let i = 0; i < moveHistory.length; i += 2) {
                    const moveNumber = Math.floor(i / 2) + 1;
                    const whiteMove = moveHistory[i];
                    const blackMove = moveHistory[i + 1];
                    
                    const moveElement = document.createElement('div');
                    moveElement.innerHTML = `
                        <span class="move-number">${moveNumber}.</span>
                        <span>${whiteMove ? whiteMove.notation : ''}</span>
                        <span>${blackMove ? blackMove.notation : ''}</span>
                    `;
                    
                    movesList.appendChild(moveElement);
                }
                
                // Соңғы жүріске скролл жасау
                movesList.scrollTop = movesList.scrollHeight;
            }

            // Ойын аяқталғанын тексеру
            function checkGameEnd() {
                // Қарапайым ойын үшін біз тек патша табылмағанын тексереміз
                // Шамамен шах/мат тексеруі
                let whiteKingFound = false;
                let blackKingFound = false;
                
                for (let row = 0; row < 8; row++) {
                    for (let col = 0; col < 8; col++) {
                        const piece = boardState[row][col];
                        if (piece && piece.type === 'king') {
                            if (piece.color === 'white') whiteKingFound = true;
                            if (piece.color === 'black') blackKingFound = true;
                        }
                    }
                }
                
                if (!whiteKingFound) {
                    endGame('Қара фигуралар жеңді!');
                } else if (!blackKingFound) {
                    endGame('Ақ фигуралар жеңді!');
                }
            }

            // Ойынды аяқтау
            function endGame(message) {
                gameOver = true;
                clearInterval(timerInterval);
                document.getElementById('game-status').textContent = message;
                document.getElementById('game-status').style.color = '#ff5722';
                updateGameInfo('Ойын аяқталды. Жаңа ойынды бастау үшін "Жаңа ойын" түймесін басыңыз.');
            }

            // Таймерді бастау
            function startTimer() {
                if (!isTimedGame) return;
                
                clearInterval(timerInterval);
                
                timerInterval = setInterval(() => {
                    if (currentPlayer === 'white') {
                        whiteTime--;
                        if (whiteTime <= 0) {
                            endGame('Уақыт бітті! Қара фигуралар жеңді!');
                            return;
                        }
                    } else {
                        blackTime--;
                        if (blackTime <= 0) {
                            endGame('Уақыт бітті! Ақ фигуралар жеңді!');
                            return;
                        }
                    }
                    
                    updateTimerDisplay();
                }, 1000);
            }

            // Таймер дисплейін жаңарту
            function updateTimerDisplay() {
                const whiteTimeDisplay = document.getElementById('white-time');
                const blackTimeDisplay = document.getElementById('black-time');
                
                whiteTimeDisplay.textContent = formatTime(whiteTime);
                blackTimeDisplay.textContent = formatTime(blackTime);
            }

            // Уақытты форматтау
            function formatTime(seconds) {
                const mins = Math.floor(seconds / 60);
                const secs = seconds % 60;
                return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
            }

            // Соңғы жүрісті қайтару
            function undoMove() {
                if (moveHistory.length === 0 || gameOver) return;
                
                const lastMove = moveHistory.pop();
                const piece = boardState[lastMove.to.row][lastMove.to.col];
                
                // Фигураны бастапқы орнына қайтару
                boardState[lastMove.from.row][lastMove.from.col] = piece;
                boardState[lastMove.to.row][lastMove.to.col] = null;
                
                // Егер ұрыс болған болса, қарсылас фигурасын қайтару
                // (жай әдіс: біз қарсылас фигурасын сақтамаймыз, сондықтан бұл қарапайым нұсқада жоқ)
                
                // Ойыншыны өзгерту
                currentPlayer = lastMove.player;
                
                // Тарихты жаңарту
                updateMoveHistory();
                
                // Тақтаны жаңарту
                renderBoard();
                updateGameStatus();
                updateGameInfo('Соңғы жүріс қайтарылды');
                
                if (gameOver) {
                    gameOver = false;
                    startTimer();
                }
            }

            // Байланыстарды орнату
            document.getElementById('new-game').addEventListener('click', () => {
                initializeBoard();
                moveHistory = [];
                selectedPiece = null;
                validMoves = [];
                currentPlayer = 'white';
                gameOver = false;
                whiteTime = 30 * 60;
                blackTime = 30 * 60;
                updateTimerDisplay();
                updateMoveHistory();
                updateGameInfo('Жаңа ойын басталды');
            });

            document.getElementById('undo-move').addEventListener('click', undoMove);

            document.getElementById('reset-game').addEventListener('click', () => {
                if (confirm('Ойынды қалпына келтіргіңіз келе ме? Барлық жүріс тарихы жойылады.')) {
                    initializeBoard();
                    moveHistory = [];
                    selectedPiece = null;
                    validMoves = [];
                    currentPlayer = 'white';
                    gameOver = false;
                    whiteTime = 30 * 60;
                    blackTime = 30 * 60;
                    updateTimerDisplay();
                    updateMoveHistory();
                    updateGameInfo('Ойын қалпына келтірілді');
                }
            });

            // Бастапқы инициализация
            initializeBoard();
            updateTimerDisplay();
        });