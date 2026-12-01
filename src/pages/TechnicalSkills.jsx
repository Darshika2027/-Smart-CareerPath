
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import '../styles/TechnicalSkills.css'

function TechnicalSkills() {
  const [skillCatalogue, setSkillCatalogue] = useState([])
  // The initial selection must come from the logged-in student's database rows.
  const [selectedSkills, setSelectedSkills] = useState([])
  const [userId, setUserId] = useState(null)
  const [loadingSkills, setLoadingSkills] = useState(true)
  const [savingSkill, setSavingSkill] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All Categories')
  const [message, setMessage] = useState('')

  // RLS in Supabase must also enforce that users see/edit only their own rows.
  useEffect(() => {
    let active = true

    async function loadMySkills() {
      setLoadingSkills(true)
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError) throw authError
        if (!user) throw new Error('Please log in to manage your technical skills.')

        // Use the database as the source of truth for skill names and IDs.
        const [catalogueResult, selectedResult] = await Promise.all([
          supabase.from('skills').select('id, name, category, icon').order('id'),
          supabase
            .from('student_skills')
            .select('skill_id')
            .eq('student_id', user.id),
        ])

        if (catalogueResult.error) throw catalogueResult.error
        if (selectedResult.error) throw selectedResult.error
        if (!active) return

        setSkillCatalogue((catalogueResult.data ?? []).map(skill => ({
          id: Number(skill.id),
          name: skill.name,
          category: skill.category,
          icon: skill.icon || '💻',
        })))
        setUserId(user.id)
        setSelectedSkills((selectedResult.data ?? []).map(row => Number(row.skill_id)))
      } catch (error) {
        if (active) setMessage(error.message || 'Could not load saved skills.')
      } finally {
        if (active) setLoadingSkills(false)
      }
    }

    loadMySkills()
    return () => { active = false }
  }, [])

  const categories = [
    'All Categories',
    ...new Set(skillCatalogue.map(skill => skill.category))
  ]

  const availableSkills = skillCatalogue.filter(skill => {
    const matchesSearch = skill.name.toLowerCase().includes(search.toLowerCase())
    const matchesCategory =
      category === 'All Categories' || skill.category === category

    return matchesSearch && matchesCategory
  })

  const addSkill = async (skillId) => {
    if (!userId || loadingSkills || savingSkill) return
    if (selectedSkills.includes(skillId)) {
      setMessage('This skill is already in your profile.')
      return
    }

    setSavingSkill(true)
    setMessage('')
    try {
      const { error } = await supabase
        .from('student_skills')
        .insert({ student_id: userId, skill_id: skillId })
      if (error) throw error
      setSelectedSkills(prev => [...prev, skillId])
      setMessage('Skill saved successfully!')
    } catch (error) {
      setMessage(error.message || 'Failed to save skill.')
    } finally {
      setSavingSkill(false)
    }
  }

  const removeSkill = async (skillId) => {
    if (!userId || loadingSkills || savingSkill) return
    setSavingSkill(true)
    setMessage('')
    try {
      const { error } = await supabase
        .from('student_skills')
        .delete()
        .eq('student_id', userId)
        .eq('skill_id', skillId)
      if (error) throw error
      setSelectedSkills(prev => prev.filter(id => id !== skillId))
      setMessage('Skill removed successfully!')
    } catch (error) {
      setMessage(error.message || 'Failed to remove skill.')
    } finally {
      setSavingSkill(false)
    }
  }

  const mySkills = skillCatalogue.filter(skill =>
    selectedSkills.includes(skill.id)
  )

  return (
    <div className="technical-page">

      {/* Banner */}
      <section className="technical-banner">
        <div className="banner-content">
          <span className="banner-shield">✓</span>
          <div>
            <h1>Technical Skills</h1>
            <p>Manage the skills in your student profile</p>
            <small>Build, enhance and track your technical skills for a stronger career.</small>
          </div>
        </div>

        <div className="banner-tech">
          <span>💻</span>
          <span>⚛️</span>
          <span>🐍</span>
          <span>☕</span>
        </div>
      </section>

      {/* Available Skills */}
      <section className="skills-panel">

        <div className="section-heading">
          <div className="heading-title">
            <span>◆</span>
            <h2>Available Technical Skills</h2>
          </div>

          <div className="skill-filters">
            <input
              type="text"
              placeholder="Search skills..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              {categories.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loadingSkills && (
          <div className="skill-message" role="status">Loading technical skills...</div>
        )}

        {message && (
          <div className="skill-message" role="status">
            {message}
            <button onClick={() => setMessage('')}>×</button>
          </div>
        )}

        <div className="available-skills-grid">
          {availableSkills.map(skill => {
            const alreadyAdded = selectedSkills.includes(skill.id)

            return (
              <div className="available-skill-card" key={skill.id}>

                <div className="skill-icon">
                  {skill.icon}
                </div>

                <div className="skill-information">
                  <h3>{skill.name}</h3>
                  <span>{skill.category}</span>
                </div>

                <button
                  className={`add-skill-button ${
                    alreadyAdded ? 'added' : ''
                  }`}
                  onClick={() => addSkill(skill.id)}
                  disabled={alreadyAdded || loadingSkills || savingSkill || !userId}
                >
                  {alreadyAdded ? '✓ Added' : '+ Add'}
                </button>

              </div>
            )
          })}
        </div>

        {availableSkills.length === 0 && (
          <p className="empty-message">
            No matching technical skills found.
          </p>
        )}

      </section>

      {/* Selected Skills */}
      <section className="selected-skills-panel">

        <div className="selected-heading">
          <div className="heading-title">
            <span>👥</span>
            <h2>My Selected Skills</h2>
          </div>

          <span className="matching-note">
            ⓘ These skills are used for internship matching and skill-gap analysis.
          </span>
        </div>

        <div className="selected-skills-list">

          {mySkills.map(skill => (
            <div className="selected-skill-item" key={skill.id}>

              <span className="selected-skill-icon">
                {skill.icon}
              </span>

              <strong>{skill.name}</strong>

              <button
                className="remove-skill-button"
                onClick={() => removeSkill(skill.id)}
                disabled={loadingSkills || savingSkill || !userId}
                aria-label={`Remove ${skill.name}`}
                title={`Remove ${skill.name}`}
              >
                ×
              </button>

            </div>
          ))}

          {mySkills.length === 0 && (
            <p className="empty-message">
              You have not selected any technical skills yet.
            </p>
          )}

        </div>

        <div className="selected-count">
          Total selected skills: <strong>{mySkills.length}</strong>
        </div>

      </section>

    </div>
  )
}

export default TechnicalSkills
