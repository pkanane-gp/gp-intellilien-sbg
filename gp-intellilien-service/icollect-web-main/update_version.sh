#!/bin/bash

# Usage: ./update_version.sh ENVIRONMENT VERSION

# Check if the correct number of arguments are provided
if [ "$#" -ne 2 ]; then
  echo "Usage: $0 ENVIRONMENT VERSION"
  exit 1
fi

# Assign the arguments to variables
environment=$1
version=$2

# Define the JSON file path
CONFIG_FILE="public/version.json"

# Debugging: Print the extracted values
echo "Environment: $environment"
echo "Version: $version"

# Replace the placeholders in the config file with the provided arguments
sed -i "s|{{ VERSION }}|$version|g" "$CONFIG_FILE"
sed -i "s|{{ ENVIRONMENT }}|$environment|g" "$CONFIG_FILE"

echo "Version file updated successfully."
