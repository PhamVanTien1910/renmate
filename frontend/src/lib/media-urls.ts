// Helper to convert media paths to displayable URLs
export function getMediaPublicUrl(path: string): string {
    if (!path) return '';
    return path;
}

// Check if a path is a document (PDF) - should not be displayed as image
export function isDocumentPath(imagePath: string): boolean {
    if (!imagePath) return false;
    return imagePath.includes('/documents/') || imagePath.toLowerCase().endsWith('.pdf');
}

// Filter out document paths from image array
export function filterOutDocuments(images: string[]): string[] {
    return (images || []).filter((img) => !isDocumentPath(img));
}
