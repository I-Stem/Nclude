"""Converts Markdown formatting to WhatsApp-compatible format.

Handles headers, bold, strikethrough, links, images, and nested bullets
using line-by-line parsing.
"""

import re
from typing import Tuple


# Bullet characters by depth level
BULLET_CHARS = {
    0: '-',   # Main level: dash
    1: '◦',   # Depth 1: hollow circle
    2: '▪',   # Depth 2: filled square
    3: '▫',   # Depth 3: hollow square
    4: '▸',   # Depth 4+: triangle
}


def _process_inline_formatting(text: str) -> str:
    """Convert inline Markdown elements to WhatsApp format.

    Args:
        text: Line containing Markdown formatting

    Returns:
        Line with WhatsApp-compatible formatting
    """
    # Bold: **text** or __text__ → *text*
    text = re.sub(r'\*\*(.+?)\*\*', r'*\1*', text)
    text = re.sub(r'__(.+?)__', r'*\1*', text)

    # Strikethrough: ~~text~~ → ~text~
    text = re.sub(r'~~(.+?)~~', r'~\1~', text)

    # Links: [text](url) → url (just the link, remove text)
    text = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', r'\2', text)

    # Images: ![alt](url) → url (just the link, remove alt text)
    text = re.sub(r'!\[([^\]]*)\]\(([^)]+)\)', r'\2', text)

    return text


def _strip_bold_markers(text: str) -> str:
    """Remove bold markers from text.

    Args:
        text: Text potentially containing bold markers

    Returns:
        Plain text without bold markers
    """
    # Remove ** first, then single *
    text = re.sub(r'\*\*(.+?)\*\*', r'\1', text)
    text = re.sub(r'\*([^*]+)\*', r'\1', text)
    return text


def _detect_line_type(line: str) -> Tuple[str, dict]:
    """Classify a line and extract its content.

    Args:
        line: Single line of Markdown text

    Returns:
        Tuple of line type and extracted info dict
    """
    stripped = line.strip()

    # Empty line
    if not stripped:
        return ('empty', {})

    # Horizontal rule: ---, ***, ___
    if re.match(r'^[\-\*\_]{3,}$', stripped):
        return ('horizontal_rule', {})

    # Header: starts with # (1-6)
    header_match = re.match(r'^(#{1,6})\s+(.+)$', line)
    if header_match:
        return ('header', {
            'level': len(header_match.group(1)),
            'content': header_match.group(2)
        })

    # Bullet: starts with optional spaces, then - or *, then space
    bullet_match = re.match(r'^(\s*)([-*])\s+(.+)$', line)
    if bullet_match:
        leading_spaces = bullet_match.group(1)
        depth = len(leading_spaces) // 2
        return ('bullet', {
            'depth': min(depth, 4),  # Cap at depth 4
            'leading_spaces': leading_spaces,
            'content': bullet_match.group(3)
        })

    # Regular line
    return ('regular', {'content': line})


def _process_header(info: dict) -> str:
    """Convert a Markdown header to WhatsApp bold format.

    Args:
        info: Dict containing header content

    Returns:
        Header text wrapped in WhatsApp bold markers
    """
    content = info['content']

    # Strip any bold markers from the content
    content = _strip_bold_markers(content)

    # Process other inline formatting (links, etc.) but not bold
    content = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', r'\2', content)
    content = re.sub(r'~~(.+?)~~', r'~\1~', content)

    # Wrap entire content in single asterisks for WhatsApp bold
    return f'*{content.strip()}*'


def _process_bullet(info: dict) -> str:
    """Convert a Markdown bullet to WhatsApp format with depth-based characters.

    Args:
        info: Dict containing bullet depth and content

    Returns:
        Bullet line with appropriate character for nesting level
    """
    depth = info['depth']
    leading_spaces = info['leading_spaces']
    content = info['content']

    # Get appropriate bullet character for this depth
    bullet_char = BULLET_CHARS.get(depth, '▸')

    # Process inline formatting in the content
    content = _process_inline_formatting(content)

    # Reconstruct the line with new bullet character
    return f'{leading_spaces}{bullet_char} {content}'


def _process_regular(info: dict) -> str:
    """Process a regular text line with inline formatting.

    Args:
        info: Dict containing line content

    Returns:
        Line with WhatsApp-compatible inline formatting
    """
    content = info['content']
    return _process_inline_formatting(content)


def markdown_to_whatsapp_formatter(text: str) -> str:
    """Convert Markdown text to WhatsApp-compatible format.

    Args:
        text: Markdown formatted string

    Returns:
        WhatsApp-compatible formatted string
    """
    if not text:
        return text

    lines = text.split('\n')
    result = []

    for line in lines:
        line_type, info = _detect_line_type(line)

        if line_type == 'empty':
            result.append('')

        elif line_type == 'horizontal_rule':
            # Skip horizontal rules (don't add to output)
            continue

        elif line_type == 'header':
            result.append(_process_header(info))

        elif line_type == 'bullet':
            result.append(_process_bullet(info))

        elif line_type == 'regular':
            result.append(_process_regular(info))

    # Join lines back together
    output = '\n'.join(result)

    # Clean up excessive newlines (3+ → 2)
    output = re.sub(r'\n{3,}', '\n\n', output)

    return output.strip()
