// Helper to convert Supabase Storage paths to public URLs
export function getSupabasePublicUrl(path: string): string {
    if (!path) return '';
    
    // If already a full URL, return as-is
    if (path.startsWith('http://') || path.startsWith('https://')) {
        return path;
    }
    
    // Storage path → <supabase>/storage/v1/object/public/<bucket>/<path>
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    if (!supabaseUrl) {
        return path;
    }
    
    // bucket name is 'rental-documents'
    const bucketName = 'rental-documents';
    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${bucketName}/${path}`;
    return publicUrl;
}

// Check if a path is a document (PDF) - should not be displayed as image
export function isDocumentPath(imagePath: string): boolean {
    if (!imagePath) return false;
    // Check if path contains '/documents/' or ends with .pdf
    return imagePath.includes('/documents/') || imagePath.toLowerCase().endsWith('.pdf');
}

// Filter out document paths from image array
export function filterOutDocuments(images: string[]): string[] {
    return (images || []).filter(img => !isDocumentPath(img));
}

