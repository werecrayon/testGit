# Tower of Hanoi Web Application

A beautiful, interactive web-based Tower of Hanoi puzzle solver with visual animations.

## Features

- 🎨 Beautiful, modern UI with gradient backgrounds
- 🎬 Animated disk movements
- 📊 Real-time solution steps display
- 🔢 Support for 1-10 disks
- 📱 Responsive design
- 🌐 Remote access capability

## Installation

1. Install dependencies:
```bash
pip install -r requirements.txt
```

## Running the Application

1. Start the Flask server:
```bash
python app.py
```

2. The server will start on port 5000 and be accessible at:
   - **Local access:** `http://localhost:5000`
   - **Remote access:** `http://<your-ip-address>:5000`

## Usage

1. Open the web application in your browser
2. Enter the number of disks (1-10)
3. Click "Solve Puzzle" to see the solution
4. Click "Play Animation" to watch the disks move step by step
5. View all solution steps in the list below

## Files

- `app.py` - Flask web application backend
- `templates/index.html` - Frontend HTML with embedded CSS and JavaScript
- `requirements.txt` - Python dependencies
- `tower_of_hanoi.py` - Original command-line version

## How It Works

The application uses the classic recursive algorithm to solve the Tower of Hanoi puzzle:
1. Move n-1 disks from source to auxiliary rod
2. Move the largest disk from source to destination
3. Move n-1 disks from auxiliary to destination rod

The minimum number of moves required is always **2^n - 1** where n is the number of disks.

## Remote Access

To access the application remotely:

1. Make sure port 5000 is open in your firewall
2. Find your IP address:
   - Linux/Mac: `ifconfig` or `ip addr show`
   - Windows: `ipconfig`
3. Access from another device using: `http://<your-ip>:5000`

For production deployment, consider using a production WSGI server like Gunicorn instead of Flask's built-in development server.
