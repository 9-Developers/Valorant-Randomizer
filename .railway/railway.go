package main

import "github.com/railwayapp/railway-go-sdk"

// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
const Partial = "limpdick.io"

func Railway(ctx railway.Context) railway.Project {
	ctx = railway.NewContext(ctx)
	limpdick_io := railway.ServiceNamed("limpdick.io", railway.ServiceConfig{
		"build": "cargo build --release --locked && cp target/release/valorant-randomizer valorant-randomizer",
		"start": "./valorant-randomizer",
		"healthcheck": "/health",
	})
	return railway.ProjectNamed("limpdick.io", []any{limpdick_io})
}
