// Dropzone
const dropzonePreviewNode = document.querySelector('#dropzone-preview-list');
if (dropzonePreviewNode) {
  dropzonePreviewNode.id = '';
  const previewTemplate = dropzonePreviewNode.parentNode.innerHTML;
  dropzonePreviewNode.parentNode.removeChild(dropzonePreviewNode);
}
