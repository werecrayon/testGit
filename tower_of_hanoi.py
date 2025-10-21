#!/usr/bin/env python3
"""
Tower of Hanoi Solver

Solves the classic Tower of Hanoi puzzle for N disks.
The puzzle involves moving disks from a source rod to a destination rod
using an auxiliary rod, following these rules:
1. Only one disk can be moved at a time
2. A disk can only be placed on top of a larger disk or on an empty rod
3. Only the top disk from any rod can be moved
"""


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
        List of tuples representing each move (from_rod, to_rod)
    """
    if moves is None:
        moves = []

    if n == 1:
        moves.append((source, destination))
        print(f"Move disk 1 from {source} to {destination}")
        return moves

    # Move n-1 disks from source to auxiliary using destination
    tower_of_hanoi(n - 1, source, auxiliary, destination, moves)

    # Move the largest disk from source to destination
    moves.append((source, destination))
    print(f"Move disk {n} from {source} to {destination}")

    # Move n-1 disks from auxiliary to destination using source
    tower_of_hanoi(n - 1, auxiliary, destination, source, moves)

    return moves


def main():
    """Main function to run the Tower of Hanoi solver."""
    print("Tower of Hanoi Solver")
    print("=" * 50)

    # Get number of disks from user
    try:
        n = int(input("Enter the number of disks (N): "))
        if n <= 0:
            print("Error: Number of disks must be positive!")
            return
    except ValueError:
        print("Error: Please enter a valid integer!")
        return

    print(f"\nSolving Tower of Hanoi with {n} disk(s)...")
    print(f"Moving from Rod A to Rod C using Rod B\n")

    # Solve the puzzle
    moves = tower_of_hanoi(n)

    # Display summary
    print("\n" + "=" * 50)
    print(f"Total number of moves: {len(moves)}")
    print(f"Minimum possible moves: {2**n - 1}")


if __name__ == "__main__":
    main()
