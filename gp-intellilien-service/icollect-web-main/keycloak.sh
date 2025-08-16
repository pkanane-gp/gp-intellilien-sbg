#!/bin/bash

# Check if a file argument is provided
if [ $# -ne 1 ]; then
    echo "Usage: $0 <filename>"
    exit 1
fi

file="$1"

# Check if file exists
if [ ! -f "$file" ]; then
    echo "Error: File '$file' not found."
    exit 1
fi

# Create a backup of the original file
# cp "$file" "${file}.backup"

# Use sed to search for the pattern and insert the new code after it
sed -i "s/+ '&scope=' + encodeURIComponent(scope);/&\n        if (kc.clientSecret) {\n            url += \"\\&client_secret=\" + encodeURIComponent(kc.clientSecret);\n        }/" "$file"

# Apply the second modification - Pattern 2
sed -i "s/params += '&client_id=' + encodeURIComponent(kc.clientId);/&\n            if (kc.clientSecret) {\n                params += \"\\&client_secret=\" + encodeURIComponent(kc.clientSecret);\n            }/g" "$file"

# Pattern 3
sed -i "s/kc.clientId = config\['resource'\];/&\n                        if (config['credentials']) {\n                            kc.clientSecret = config['credentials']['secret'];\n                        }/g" "$file"

# Pattern 4
sed -i "s/kc.clientId = config.clientId;/&\n            if (config['credentials']) {\n                kc.clientSecret = config['credentials']['secret'];\n            }/g" "$file"

# Check if sed command was successful
if [ $? -eq 0 ]; then
    echo "File modified successfully."
else
    echo "Error: Failed to modify file."
    # Restore from backup if modification failed
    # mv "${file}.backup" "$file"
    exit 1
fi