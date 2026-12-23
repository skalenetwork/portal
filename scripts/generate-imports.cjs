const fs = require('fs');
const path = require('path');

const rootDir = process.argv[2];

if (!rootDir) {
    console.error('Please provide a root directory as an argument.');
    process.exit(1);
}

const getSvgFilesInDir = (dir) => {
    return fs.readdirSync(dir).filter(file => {
        const ext = path.extname(file);
        return ['.png', '.svg', '.gif', '.webp', '.jpeg', '.jpg'].includes(ext);
    }).map(file => path.join(dir, file))
};

const generateNamespaceExportsForDir = (dir) => {
    const svgFiles = getSvgFilesInDir(dir);

    if (svgFiles.length === 0) return; // Skip folders without SVGs

    const namespaceExports = svgFiles.map(file => {
        const fileName = path.basename(file);
        // file names come from community-submitted metadata and are written into generated
        // source code: only allow plain names so they can't inject anything into the bundle
        if (!/^[A-Za-z0-9_.-]+$/.test(fileName)) {
            throw new Error(`Unsafe asset file name: ${JSON.stringify(fileName)}`);
        }
        const variableName = path.basename(file, path.extname(file))
            .replace(/^(_+)/, '$1')
            .replace(/-([a-z0-9])/gi, (_, g) => g.toUpperCase());
        if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(variableName)) {
            throw new Error(`Asset file name is not a valid identifier: ${JSON.stringify(fileName)}`);
        }
        return `export * as ${variableName} from ${JSON.stringify(`./${fileName}`)};`;
    }).join('\n');

    const outputPath = path.join(dir, 'index.ts');
    fs.writeFileSync(outputPath, namespaceExports, 'utf-8');
};

const walkDirectories = (dir) => {
    const items = fs.readdirSync(dir);

    for (const item of items) {
        const itemPath = path.join(dir, item);
        const stat = fs.statSync(itemPath);

        if (stat && stat.isDirectory()) {
            generateNamespaceExportsForDir(itemPath);
            walkDirectories(itemPath);
        }
    }
};

generateNamespaceExportsForDir(rootDir);  // Generate for rootDir itself
walkDirectories(rootDir);                 // Then walk its subdirectories
