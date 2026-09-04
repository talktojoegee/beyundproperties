import nx from "@nx/eslint-plugin";

export default [
    ...nx.configs["flat/base"],
    ...nx.configs["flat/typescript"],
    ...nx.configs["flat/javascript"],
    {
        ignores: [
            "**/dist",
            "**/out-tsc",
            "**/generated/**",
            "**/node_modules/**",
            "**/public/lahomes/**"
        ]
    },
    {
        files: [
            "**/*.ts",
            "**/*.tsx",
            "**/*.js",
            "**/*.jsx"
        ],
        rules: {
            "@nx/enforce-module-boundaries": [
                "error",
                {
                    enforceBuildableLibDependency: true,
                    allow: [
                        "^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$"
                    ],
                    ignoredCircularDependencies: [
                        ["backend-tenancy", "backend-permissions"],
                        ["backend-auth", "backend-database"],
                        ["backend-auth", "backend-marketplace"],
                        ["backend-auth", "backend-tenancy"],
                        ["backend-marketplace", "backend-database"],
                        ["backend-marketplace", "backend-tenancy"],
                        ["backend-notifications", "backend-database"],
                        ["backend-notifications", "backend-auth"],
                        ["backend-notifications", "backend-tenancy"]
                    ],
                    depConstraints: [
                        {
                            sourceTag: "scope:shared",
                            onlyDependOnLibsWithTags: ["scope:shared"]
                        },
                        {
                            sourceTag: "scope:domain",
                            onlyDependOnLibsWithTags: ["scope:shared", "scope:domain"]
                        },
                        {
                            sourceTag: "scope:backend",
                            onlyDependOnLibsWithTags: ["scope:shared", "scope:domain", "scope:backend"]
                        },
                        {
                            sourceTag: "scope:feature",
                            onlyDependOnLibsWithTags: [
                                "scope:shared",
                                "scope:domain",
                                "scope:backend",
                                "scope:addon"
                            ]
                        },
                        {
                            sourceTag: "scope:addon",
                            onlyDependOnLibsWithTags: ["scope:shared", "scope:domain", "scope:backend", "scope:addon"]
                        },
                        {
                            sourceTag: "scope:frontend",
                            onlyDependOnLibsWithTags: ["scope:shared", "scope:frontend"]
                        },
                        {
                            sourceTag: "scope:app",
                            onlyDependOnLibsWithTags: [
                                "scope:shared",
                                "scope:domain",
                                "scope:backend",
                                "scope:feature",
                                "scope:addon",
                                "scope:frontend"
                            ]
                        }
                    ]
                }
            ]
        }
    },
    {
        files: [
            "**/*.ts",
            "**/*.tsx",
            "**/*.cts",
            "**/*.mts",
            "**/*.js",
            "**/*.jsx",
            "**/*.cjs",
            "**/*.mjs"
        ],
        // Override or add rules here
        rules: {}
    }
];
