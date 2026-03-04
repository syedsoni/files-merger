"""
ColorFi Merge - Flask Backend Server
MERGES files into ONE single file with content concatenated
"""

from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
import os
import zipfile
import uuid
import json
from datetime import datetime
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'uploads')
MERGED_FOLDER = os.path.join(os.path.dirname(__file__), 'merged')

# Create directories if they don't exist
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(MERGED_FOLDER, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 500 * 1024 * 1024  # 500MB max

# In-memory storage for session files
session_files = {}

# API Routes

@app.route('/')
def index():
    """Serve the main HTML file"""
    return send_file('index.html')

@app.route('/api/upload', methods=['POST'])
def upload_files():
    """Upload files to the server"""
    try:
        session_id = request.form.get('session_id', str(uuid.uuid4()))
        print(f"Upload request - session_id: {session_id}")
        
        if session_id not in session_files:
            session_files[session_id] = []
            print(f"Created new session: {session_id}")
        
        uploaded_files = []
        
        if 'files' not in request.files:
            return jsonify({'success': False, 'error': 'No files provided'}), 400
        
        files = request.files.getlist('files')
        print(f"Uploading {len(files)} files")
        
        for file in files:
            if file.filename == '':
                continue
            
            # Generate unique filename
            unique_filename = f"{uuid.uuid4()}_{secure_filename(file.filename)}"
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
            file.save(filepath)
            
            file_info = {
                'id': unique_filename,
                'name': file.filename,
                'size': os.path.getsize(filepath),
                'path': filepath
            }
            
            session_files[session_id].append(file_info)
            uploaded_files.append({
                'id': file_info['id'],
                'name': file_info['name'],
                'size': file_info['size']
            })
        
        print(f"Session {session_id} now has {len(session_files[session_id])} files")
        
        return jsonify({
            'success': True,
            'session_id': session_id,
            'files': uploaded_files
        })
    
    except Exception as e:
        print(f"Upload error: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/files/<session_id>', methods=['GET'])
def get_files(session_id):
    """Get files for a specific session"""
    try:
        files = session_files.get(session_id, [])
        
        return jsonify({
            'success': True,
            'files': [{'id': f['id'], 'name': f['name'], 'size': f['size']} for f in files]
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/files/<session_id>/<file_id>', methods=['DELETE'])
def delete_file(session_id, file_id):
    """Delete a specific file from a session"""
    try:
        if session_id not in session_files:
            return jsonify({'success': False, 'error': 'Session not found'}), 404
        
        files = session_files[session_id]
        file_to_delete = None
        
        for f in files:
            if f['id'] == file_id:
                file_to_delete = f
                break
        
        if not file_to_delete:
            return jsonify({'success': False, 'error': 'File not found'}), 404
        
        # Delete file from disk
        if os.path.exists(file_to_delete['path']):
            os.remove(file_to_delete['path'])
        
        # Remove from session
        session_files[session_id] = [f for f in files if f['id'] != file_id]
        
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/files/<session_id>', methods=['DELETE'])
def clear_session(session_id):
    """Clear all files from a session"""
    try:
        if session_id in session_files:
            for f in session_files[session_id]:
                if os.path.exists(f['path']):
                    os.remove(f['path'])
            del session_files[session_id]
        
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/merge', methods=['POST'])
def merge_files():
    """MERGE files into ONE single file with content concatenated"""
    try:
        data = request.get_json()
        session_id = data.get('session_id')
        output_format = data.get('output_format', 'zip')
        
        if not session_id or session_id not in session_files:
            return jsonify({'success': False, 'error': 'No files to merge'}), 400
        
        files = session_files[session_id]
        
        if not files:
            return jsonify({'success': False, 'error': 'No files to merge'}), 400
        
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        
        # For single file, just rename
        if len(files) == 1:
            file_info = files[0]
            if os.path.exists(file_info['path']):
                new_filename = f"merged_{timestamp}.{output_format}"
                new_path = os.path.join(MERGED_FOLDER, new_filename)
                
                import shutil
                shutil.copy2(file_info['path'], new_path)
                
                os.remove(file_info['path'])
                del session_files[session_id]
                
                return jsonify({
                    'success': True,
                    'download_url': f'/merged/{new_filename}',
                    'filename': new_filename,
                    'output_format': output_format
                })
        
        # MERGE multiple files into ONE single file
        merged_filename = f"merged_{timestamp}.{output_format}"
        merged_filepath = os.path.join(MERGED_FOLDER, merged_filename)
        
        if output_format == 'zip':
            # ZIP is special - it creates a container
            with zipfile.ZipFile(merged_filepath, 'w', zipfile.ZIP_DEFLATED) as zipf:
                for file_info in files:
                    if os.path.exists(file_info['path']):
                        zipf.write(file_info['path'], file_info['name'])
        
        elif output_format == 'pdf':
            # Merge PDF files into ONE PDF
            try:
                import PyPDF2
                
                merger = PyPDF2.PdfMerger()
                pdf_count = 0
                
                for file_info in files:
                    if os.path.exists(file_info['path']) and file_info['name'].lower().endswith('.pdf'):
                        try:
                            merger.append(file_info['path'])
                            pdf_count += 1
                        except:
                            pass
                
                if pdf_count > 0:
                    with open(merged_filepath, 'wb') as output:
                        merger.write(output)
                    merger.close()
                else:
                    # No PDFs - concatenate all files as binary
                    with open(merged_filepath, 'wb') as outfile:
                        for file_info in files:
                            if os.path.exists(file_info['path']):
                                with open(file_info['path'], 'rb') as infile:
                                    outfile.write(infile.read())
                    output_format = 'bin'
            except ImportError:
                # No PyPDF2 - concatenate all files as binary
                with open(merged_filepath, 'wb') as outfile:
                    for file_info in files:
                        if os.path.exists(file_info['path']):
                            with open(file_info['path'], 'rb') as infile:
                                outfile.write(infile.read())
                output_format = 'bin'
        
        elif output_format == 'txt':
            # MERGE text files into ONE text file
            with open(merged_filepath, 'w', encoding='utf-8', errors='ignore') as outfile:
                for i, file_info in enumerate(files):
                    if os.path.exists(file_info['path']):
                        outfile.write(f"\n{'='*50}\n")
                        outfile.write(f"FILE: {file_info['name']}\n")
                        outfile.write(f"{'='*50}\n")
                        try:
                            with open(file_info['path'], 'r', encoding='utf-8', errors='ignore') as infile:
                                outfile.write(infile.read())
                        except:
                            outfile.write(f"[Binary content - see original file: {file_info['name']}]\n")
                        outfile.write("\n")
        
        elif output_format == 'csv':
            # MERGE CSV files into ONE CSV
            with open(merged_filepath, 'w', encoding='utf-8', errors='ignore') as outfile:
                header_written = False
                for file_info in files:
                    if os.path.exists(file_info['path']):
                        try:
                            with open(file_info['path'], 'r', encoding='utf-8', errors='ignore') as infile:
                                lines = infile.readlines()
                                if lines:
                                    if not header_written:
                                        outfile.write(lines[0])
                                        header_written = True
                                    # Write data rows (skip header)
                                    outfile.writelines(lines[1:])
                        except:
                            pass
        
        elif output_format == 'json':
            # MERGE JSON files into ONE JSON array
            all_data = []
            for file_info in files:
                if os.path.exists(file_info['path']):
                    try:
                        with open(file_info['path'], 'r', encoding='utf-8', errors='ignore') as infile:
                            data = json.load(infile)
                            if isinstance(data, list):
                                all_data.extend(data)
                            else:
                                all_data.append({"file": file_info['name'], "data": data})
                    except:
                        all_data.append({"file": file_info['name'], "note": "Could not parse as JSON"})
            
            with open(merged_filepath, 'w', encoding='utf-8') as outfile:
                json.dump(all_data, outfile, indent=2)
        
        elif output_format == 'html':
            # MERGE into ONE HTML file
            with open(merged_filepath, 'w', encoding='utf-8') as outfile:
                outfile.write("""<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Merged Content</title>
    <style>
        body { font-family: Arial; margin: 40px; background: #f0f0f0; }
        .file { background: white; margin: 20px; padding: 20px; border-radius: 8px; }
        h2 { color: #FF6B6B; }
        pre { background: #f5f5f5; padding: 10px; overflow-x: auto; }
    </style>
</head>
<body>
    <h1>Merged Files Content</h1>
""")
                for file_info in files:
                    outfile.write(f'<div class="file"><h2>{file_info["name"]}</h2><pre>')
                    try:
                        with open(file_info['path'], 'r', encoding='utf-8', errors='ignore') as infile:
                            content = infile.read()
                            outfile.write(content[:10000])  # Limit size
                            if len(content) > 10000:
                                outfile.write(f"\n\n[... Content truncated, original size: {len(content)} bytes ...]")
                    except:
                        outfile.write(f"[Binary file - {file_info['size']} bytes]")
                    outfile.write('</pre></div>\n')
                outfile.write('</body></html>')
        
        elif output_format == 'docx':
            # Try to create DOCX, else concatenate binary
            try:
                from docx import Document
                
                doc = Document()
                doc.add_heading('Merged Documents', 0)
                
                for file_info in files:
                    doc.add_heading(file_info['name'], level=2)
                    try:
                        with open(file_info['path'], 'r', encoding='utf-8', errors='ignore') as infile:
                            doc.add_paragraph(infile.read())
                    except:
                        doc.add_paragraph(f"[Binary file - {file_info['size']} bytes]")
                
                doc.save(merged_filepath)
            except ImportError:
                # No python-docx - concatenate binary
                with open(merged_filepath, 'wb') as outfile:
                    for file_info in files:
                        if os.path.exists(file_info['path']):
                            with open(file_info['path'], 'rb') as infile:
                                outfile.write(infile.read())
                output_format = 'bin'
        
        else:
            # For any other format (iso, bin, etc) - CONCATENATE ALL FILES INTO ONE
            with open(merged_filepath, 'wb') as outfile:
                for file_info in files:
                    if os.path.exists(file_info['path']):
                        # Write a separator marker
                        separator = f"\n--- START OF FILE: {file_info['name']} ---\n".encode('utf-8')
                        outfile.write(separator)
                        
                        # Write file content
                        with open(file_info['path'], 'rb') as infile:
                            outfile.write(infile.read())
                        
                        separator = f"\n--- END OF FILE: {file_info['name']} ---\n".encode('utf-8')
                        outfile.write(separator)
        
        # Clean up uploaded files
        for file_info in files:
            if os.path.exists(file_info['path']):
                try:
                    os.remove(file_info['path'])
                except:
                    pass
        
        if session_id in session_files:
            del session_files[session_id]
        
        return jsonify({
            'success': True,
            'download_url': f'/merged/{merged_filename}',
            'filename': merged_filename,
            'output_format': output_format,
            'files_merged': len(files)
        })
    
    except Exception as e:
        print(f"Merge error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/merged/<filename>')
def download_file(filename):
    """Download merged file"""
    return send_from_directory(MERGED_FOLDER, filename, as_attachment=True)

@app.route('/<path:filename>')
def serve_static(filename):
    """Serve static files"""
    if filename == 'favicon.ico':
        return '', 204
    return send_file(filename)

@app.route('/api/debug/sessions')
def debug_sessions():
    """Debug endpoint to see all sessions"""
    return jsonify({
        'sessions': {sid: len(files) for sid, files in session_files.items()},
        'total_sessions': len(session_files)
    })

if __name__ == '__main__':
    print("=" * 60)
    print("🎨 ColorFi Merge - True File Merger")
    print("=" * 60)
    print("MERGES files into ONE single file with content!")
    print("=" * 60)
    print(f"Server running at: http://localhost:8080")
    print("=" * 60)
    app.run(host='0.0.0.0', port=8080, debug=True)

