#!/usr/bin/env python3
"""
Tower of Hanoi Web Application
A Flask-based web interface for the Tower of Hanoi puzzle solver.
"""

from flask import Flask, render_template, request, jsonify

app = Flask(__name__)


def tower_of_hanoi(n, source='A', destination='C', auxiliary='B', moves=None):
    """
    Solve the Tower of Hanoi puzzle recursively.

    Args:
        n: Number of disks to move
        source: Name of the source rod
        destination: Name of the destination rod
        auxiliary: Name of the auxiliary rod
        moves: List to store the moves (optional)

    Returns:
        List of dictionaries representing each move with disk number and rods
    """
    if moves is None:
        moves = []

    if n == 1:
        moves.append({
            'disk': 1,
            'from': source,
            'to': destination,
            'description': f"Move disk 1 from {source} to {destination}"
        })
        return moves

    # Move n-1 disks from source to auxiliary using destination
    tower_of_hanoi(n - 1, source, auxiliary, destination, moves)

    # Move the largest disk from source to destination
    moves.append({
        'disk': n,
        'from': source,
        'to': destination,
        'description': f"Move disk {n} from {source} to {destination}"
    })

    # Move n-1 disks from auxiliary to destination using source
    tower_of_hanoi(n - 1, auxiliary, destination, source, moves)

    return moves


@app.route('/')
def index():
    """Render the main page."""
    return render_template('index.html')


@app.route('/solve', methods=['POST'])
def solve():
    """Solve the Tower of Hanoi puzzle for the given number of disks."""
    try:
        data = request.get_json()
        n = int(data.get('disks', 3))

        if n <= 0:
            return jsonify({'error': 'Number of disks must be positive!'}), 400

        if n > 10:
            return jsonify({'error': 'Maximum 10 disks allowed for web interface!'}), 400

        # Solve the puzzle
        moves = tower_of_hanoi(n)

        return jsonify({
            'success': True,
            'disks': n,
            'moves': moves,
            'total_moves': len(moves),
            'minimum_moves': 2**n - 1
        })

    except ValueError:
        return jsonify({'error': 'Invalid number of disks!'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    # Run on all interfaces (0.0.0.0) to allow remote access
    app.run(host='0.0.0.0', port=5000, debug=True)
